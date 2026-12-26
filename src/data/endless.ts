import type { StageDef } from '../types';
import { DEITIES } from './deities';

// Two front/flank pairs surrounding the boss, then a sixth position in
// reserve. Keep formation, skill hints and role substitutions together.
// Sixteen plans vs five lords: the next visit to a scene has a new plan.
type Wing = [string,string];
type Company = [name:string, tip:string, left:Wing, right:Wing, reserve:string, relief:Wing];
const companies: Company[] = [
  ['沧海引雷','先净化潮湿，防止闻仲借感电为全军回怒。',
    ['enemy_yaksha','wen_zhong'],['sha_wujing','leizhenzi'],'yunxiao',['ao_bing','zhao_gongming']],
  ['三昧连营','灼烧会蔓延到同列。分散主力，优先压制红孩儿。',
    ['nezha','hong_haier'],['enemy_fire_demon','tieshan'],'sun_wukong',['xingtian','enemy_fox_spirit']],
  ['两仪玄甲','先破盾，再打敖丙身后的同列目标。',
    ['ao_bing','shen_gongbao'],['zhu_bajie','laojun'],'jiang_ziya',['enemy_sky_guard','hou_yi']],
  ['穿云猎阵','杨戬和后羿直指后排。换位避开锁列，给治疗者留盾。',
    ['xingtian','hou_yi'],['sun_wukong','yang_jian'],'baize',['enemy_chaos_fiend','fuxi']],
  ['逆流断法','云霄与赵公明连续削怒。用专属牌抢先出手。',
    ['niu_mowang','yunxiao'],['enemy_yaksha','zhao_gongming'],'yuanshi',['sha_wujing','enemy_thunder_warden']],
  ['补天灵契','女娲会与主攻结契。先切后排，阻止造化叠满。',
    ['pangu','nuwa'],['nezha','leizhenzi'],'enemy_sky_guard',['zhu_bajie','shen_gongbao']],
  ['金鸣剑雨','金系会续接剑印。优先清除剑印，压住通天的怒气。',
    ['enemy_sky_guard','tongtian'],['sun_wukong','hou_yi'],'jiang_ziya',['enemy_fire_demon','laojun']],
  ['万妖蚀骨','申公豹叠减益，白泽乘势破法。保留群体净化。',
    ['sha_wujing','shen_gongbao'],['xingtian','baize'],'tieshan',['enemy_chaos_fiend','fuxi']],
  ['摧城破阵','牛魔王破盾追击。优先保护残血前排，别只依靠薄盾。',
    ['niu_mowang','yuanshi'],['nezha','zhao_gongming'],'hong_haier',['sun_wukong','yang_jian']],
  ['莲台渡厄','观音菩萨会将溢出治疗转为护盾。集中火力逐个击破，避免平摊伤害。',
    ['zhu_bajie','guanyin'],['enemy_sky_guard','hou_yi'],'yunxiao',['sha_wujing','enemy_thunder_warden']],
  ['八卦天罚','伏羲强化阵眼，元始驱散增益。先破阵，再上护法。',
    ['enemy_chaos_fiend','fuxi'],['sun_wukong','yuanshi'],'wen_zhong',['pangu','leizhenzi']],
  ['龙鳞惊涛','敖丙护列，雷震子引雷传导。尽快打断水雷连击。',
    ['ao_bing','leizhenzi'],['enemy_yaksha','yunxiao'],'yang_jian',['xingtian','shen_gongbao']],
  ['西行护法','唐僧每轮解控一次。错开眩晕与封法，压住悟空的第三棒。',
    ['sun_wukong','tang_sanzang'],['zhu_bajie','jiang_ziya'],'sha_wujing',['sha_wujing','hong_haier']],
  ['焚金裂甲','先火后金触发熔甲。防住第一轮灼烧，再截击剑阵。',
    ['enemy_fire_demon','hong_haier'],['nezha','tongtian'],'hou_yi',['enemy_sky_guard','tieshan']],
  ['擎天反戈','持盾盘古会代受，半血刑天必反击。先驱散，再爆发。',
    ['pangu','baize'],['xingtian','laojun'],'shen_gongbao',['zhu_bajie','zhao_gongming']],
  ['风雷夺旗','铁扇会反送灼烧。避开火攻，防止雷与水连锁。',
    ['sha_wujing','tieshan'],['enemy_thunder_warden','wen_zhong'],'fuxi',['ao_bing','yuanshi']],
];

const incarnations:Record<string,string>={
  boss_aobing:'ao_bing',boss_niumowang:'niu_mowang',boss_wenzhong:'wen_zhong',
};
const substitutes:Record<string,string>={ao_bing:'enemy_yaksha',niu_mowang:'xingtian',wen_zhong:'leizhenzi'};

// Use only the extra seat on one rotation in three. Keep the defining lanes,
// the opening sixteen fights and the original boss intact.
const guestReserves:Record<string,string>={
  沧海引雷:'yuhuang', 穿云猎阵:'kunpeng', 补天灵契:'hongjun',
  万妖蚀骨:'luohou', 八卦天罚:'xifang', 擎天反戈:'donghuang',
};

export function endlessCompany(floor:number,boss:string,lv:number,mult:number) {
  const n=floor-1;
  const cycle=Math.floor(n/companies.length);
  const [name,tip,a,b,reserve,relief]=companies[n%companies.length];
  // First six on 9, one in three until 15, then alternate until full strength.
  const full=floor>=19 || (floor>=15 ? floor%2===1 : floor>=9 && floor%3===0);
  const wings=[...a,...b];
  const replace=cycle%3;
  // The flank that defines the tactic stays in formation. The opposite
  // troops can rotate, including who shares a lane with the shield bearer.
  const rotateFront=[2,2,2,0,2,2,2,2,2,2,0,2,2,2, -1,0];
  const rotateRear=[3,3,1,-1,-1,3,3,-1,3,3,3,3,3,1,3,-1];
  const alternate=replace===1?rotateFront[n%companies.length]:replace===2?rotateRear[n%companies.length]:-1;
  if(alternate>=0) {
    const choice=relief[alternate%2];
    if(!wings.includes(choice) && (!full||choice!==reserve)) wings[alternate]=choice;
  }
  const guest=replace===1?guestReserves[name]:undefined;
  if(full)wings.push(guest && !(guest==='luohou' && boss==='boss_luohou') ? guest : reserve);
  const mirror=(cycle+n)%2;
  const slots=mirror?[5,2,3,0,1]:[3,0,5,2,1];
  let note=tip;
  const followers=wings.map((initial,i)=>{
    let id=initial;
    if(id===incarnations[boss]){
      const replacement=substitutes[id];
      id=[replacement,'enemy_chaos_fiend','enemy_thunder_warden','enemy_sky_guard'].find(v=>!wings.includes(v))!;
      if(note.includes(DEITIES[initial].name))note='首领亲自领阵。留意同列追击，先破阵再集火后排。';
    }
    const def=DEITIES[id],slot=slots[i];
    const {hp,atk}=def.baseStats;
    const front=slot>=3;
    // Half of the innate stat spread survives the rank adjustment. Avoid
    // giving a healer, an assassin and a front-line tank identical bodies.
    const restorer=['guanyin','tang_sanzang','nuwa'].includes(id);
    const health=(front?.83:restorer?.68:.769)*(.48+.52*(front?1480:1220)/hp);
    const attack=(def.playable?.304:.58)*(.51+.49*168/atk);
    return {deityId:id,slot,level:lv,hpMult:mult*health,atkMult:mult*attack};
  });
  const commander={deityId:boss,slot:4,level:lv+1,hpMult:mult*.921,atkMult:mult*.946,isBoss:true,bossPhases:2};
  const enemies:StageDef['enemies']=[followers[0],commander,...followers.slice(1)];
  return {name,note,enemies};
}
