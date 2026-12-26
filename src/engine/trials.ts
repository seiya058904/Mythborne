import { ASCENSIONS } from '../data/apotheosis';
import { DEITIES } from '../data/deities';
import type { SaveSlotData, SceneId, StageDef } from '../types';
import { deityPower, formationPower } from './power';
import { computeDeityStats, trainingOverride } from './progression';

type Line = [string, string, string];
type Trial = [SceneId, string, Line, Line, string];
const dragon='boss_aobing', ox='boss_niumowang', king='boss_lijing', duke='boss_wenzhong', devil='boss_luohou';
const wave='enemy_yaksha', fire='enemy_fire_demon', gate='enemy_sky_guard', fox='enemy_fox_spirit',
  bolt='enemy_thunder_warden', dark='enemy_chaos_fiend';
const sea='east_sea', volcano='flame_mountain', sky='heaven_gate', sword='sword_array', chaos='primordial_chaos';

// The first row holds the approaches, the second protects the array. The
// ordeal reuses real enemies and their public intents, right down to phase two.
const trials: Record<string, Trial> = {
  xifang: [sea,'liangyi',[wave,dragon,dark],[bolt,duke,fox],'龙枪布雨，闻仲引雷。趁潮湿未至，先以净衣护住同伴。'],
  donghuang: [volcano,'zhuxian',[fire,ox,fire],[bolt,fire,dark],'牛魔王踏火破阵。让太一在前排接招，以钟声反震。'],
  yuhuang: [sky,'jiuqu',[gate,king,gate],[bolt,fox,bolt],'九曲阵压住众将怒气。先破阵，再聚力击穿金塔。'],
  kunpeng: [sea,'liangyi',[wave,dragon,gate],[fox,fire,bolt],'两仪阵与妖狐轮流疗伤。先断狐妖的救援，再破阵。'],
  hongjun: [chaos,'jiuqu',[dark,ox,dark],[fox,devil,bolt],'魔祖借九曲阵压住全队怒气。先破阵，再断妖狐的治疗。'],
  luohou: [sky,'bagua',[gate,king,gate],[bolt,duke,fire],'金塔护住雷部。先破玄甲阵，趁闻仲出手前扫清前排。'],
  sun_wukong: [sky,'liangyi',[fire,king,dark],[bolt,duke,bolt],'金阙双将挡道。先破李靖的重盾，再断闻仲落雷。'],
  yang_jian: [chaos,'jiuqu',[dark,ox,fire],[fox,devil,fox],'双狐藏于魔祖身侧。越过前阵，先断后方生机。'],
  nezha: [sea,'wuxing',[wave,dragon,wave],[bolt,king,bolt],'龙枪布雨，双雷相应。先消去潮湿，莫让雷火借势。'],
  pangu: [chaos,'zhuxian',[dark,devil,dark],[fire,ox,bolt],'黑莲未落，地火先至。以巨盾接下正面的两轮巨浪。'],
  nuwa: [chaos,'jiuqu',[fire,ox,dark],[bolt,devil,fire],'天柱倾颓，群魔纵火。留好净化，再为残阵补天。'],
  fuxi: [sword,'bagua',[gate,gate,dark],[fox,duke,bolt],'八卦封门。择阵眼、破敌阵，抢在雷部之前出手。'],
  laojun: [volcano,'wuxing',[fire,ox,fire],[fox,devil,fire],'丹炉起火。以水制焰，莫让灼火留到魔祖出手。'],
  yuanshi: [sword,'zhuxian',[gate,king,dark],[bolt,duke,bolt],'雷台前列有金塔护持。聚怒驱散，再以神雷压制后列。'],
  tongtian: [sword,'liangyi',[dark,ox,dark],[bolt,king,fox],'两仪困住万仙。先叠剑印，再斩金塔下的守军。'],
  xingtian: [sword,'zhuxian',[gate,ox,gate],[fire,bolt,fire],'重兵夹道。将刑天置于阵前，护住残血时的反击。'],
  hou_yi: [volcano,'wuxing',[fire,ox,fire],[fire,fox,fire],'烈焰遮日。留出稳固后排，让后羿射穿三层火幕。'],
  baize: [chaos,'bagua',[dark,devil,fire],[fox,bolt,fox],'妖狐左右相护。标出破绽，让穿阵奇袭落在要害。'],
  yunxiao: [sea,'jiuqu',[wave,dragon,gate],[bolt,bolt,fox],'潮引雷动。控住两翼怒气，为最弱的同伴续盾。'],
  hong_haier: [volcano,'liangyi',[gate,ox,fire],[dark,fox,fire],'斩不断的焰山精怪。让每一缕真火都为你续怒。'],
  tieshan: [volcano,'zhuxian',[fire,ox,dark],[bolt,fire,bolt],'风助火势。夺走雷部的先手，让水军压住火线。'],
  zhao_gongming: [sea,'bagua',[gate,dragon,gate],[fox,fox,bolt],'潮头双盾，潮尾双狐。守住玄坛，以战养战。'],
  guanyin: [sea,'liangyi',[wave,dark,wave],[bolt,duke,bolt],'海上雷暴将至。先将甘露化盾，雷落后再施净化。'],
  niu_mowang: [sky,'bagua',[gate,king,gate],[fire,fox,bolt],'天兵以塔镇山。让混铁棍击碎整排金甲。'],
  wen_zhong: [sword,'wuxing',[wave,dragon,gate],[bolt,dark,bolt],'双蛟缠上龙枪。引潮入阵，再以雷霆接力。'],
  tang_sanzang: [chaos,'jiuqu',[fire,devil,dark],[fox,fire,fox],'心魔借火而来。留一手净化，救回燃尽的同伴。'],
  ao_bing: [sea,'wuxing',[wave,dragon,wave],[bolt,'',bolt],'双雷截流。让最怕落雷的同伴站在龙鳞之后。'],
  jiang_ziya: [sword,'liangyi',[gate,fire,gate],[fox,duke,''],'雷部列阵。先发号令，让专属牌为危急队友续怒。'],
  leizhenzi: [sea,'jiuqu',[wave,dragon,wave],['',dark,bolt],'潮生海门。以水湿敌，连雷可及后列。'],
  shen_gongbao: [sea,'bagua',[gate,dragon,dark],[fox,'',bolt],'祸水临门。抢先压低敌方攻势，再削龙鳞。'],
  zhu_bajie: [sky,'liangyi',[gate,king,fire],[bolt,'',fire],'金阙重开。前排受击蓄怒，用破甲拆掉高塔。'],
  sha_wujing: [sea,'zhuxian',[dark,ox,wave],[fox,fire,''],'流沙卷起。护住同列，防备蛮牛的贯穿一击。'],
};

const thresholds = {
  gold: { level:30, cost:1, hp:1.62, atk:1.24 },
  prism: { level:40, cost:4, hp:2.1, atk:1.6 },
  origin: { level:45, cost:9, hp:2.46, atk:1.72 },
  legend: { level:50, cost:9, hp:2.82, atk:1.9 },
};

function requirements(id:string) {
  const tier=thresholds[ASCENSIONS[id].rank];
  const override=trainingOverride(id);
  return override ? {...tier,level:override.level,cost:override.cost} : tier;
}

export function trialStatus(s:SaveSlotData,id:string) {
  const p=DEITIES[id]?.playable?ASCENSIONS[id]:undefined;
  if(!p)return {level:50,cost:0,state:'missing' as const};
  const o=s.roster[id];
  const {level,cost}=requirements(id);
  const state=!o?'missing':o.awakened?'complete':o.level<level?'train':
    !Number.isSafeInteger(s.daoSource)||s.daoSource<cost?'source':'ready';
  return {level,cost,state} as const;
}

// Historical battle definitions remain available for replay fixtures only.
export function trialStage(id:string):StageDef {
  const p=ASCENSIONS[id], t=requirements(id);
  const [scene,array,front,back,tacticalTip]=trials[id];
  const enemies=[...back,...front].flatMap((deityId,slot)=>{
    if (!deityId) return [];
    const isBoss=deityId.startsWith('boss_');
    return [{ deityId,slot,level:t.level,isBoss,hpMult:t.hp*(isBoss?1.24:1)*(id==='sun_wukong'?.76:1),atkMult:t.atk*(isBoss?1:.92) }];
  });
  return { id:'trial-'+id,trialHero:id,chapter:7,stageNum:1,scene,name:'证道 · '+p.ordeal,
    recommendedLv:t.level,tacticalTip,enemies,enemyArrayId:'array_'+array,rewards:{ jade:0,gold:0,firstClearJade:0 } };
}

export function trialPreview(s:SaveSlotData,id:string) {
  const base=s.roster[id]??{id,level:1,realm:0,stars:1,skillLv:1};
  const before={...base,awakened:false},after={...base,awakened:true};
  const team=(o:typeof before)=>formationPower({...s,roster:{...s.roster,[id]:o}}).total;
  return { oldStats:computeDeityStats(before),newStats:computeDeityStats(after),
    oldPower:deityPower(before).total,newPower:deityPower(after).total,oldTeam:team(before),newTeam:team(after) };
}

export function ascend(s:SaveSlotData,id:string, persist:(s:SaveSlotData)=>boolean):boolean {
  if (!DEITIES[id]?.playable) return false;
  const {state,cost}=trialStatus(s,id);
  if(state!=='ready')return false;
  const original=s.roster[id];
  s.daoSource-=cost;
  s.roster[id]={...original,awakened:true};
  if(persist(s))return true;
  s.roster[id]=original;
  s.daoSource+=cost;
  return false;
}
