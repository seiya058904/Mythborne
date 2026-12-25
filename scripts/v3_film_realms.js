/** Auditions for four ensemble battles. This uses a staged collection,
 * not player data. Only the initial team, stage and seed go to the recorder.
 * The default planner knows nothing about the audition or selected seed. */
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildEndlessStage } from '../src/data/campaign';
import { advanceGrowth } from '../src/engine/progression';
import { formationPower } from '../src/engine/power';
import { ascend, trialStage, trialStatus } from '../src/engine/trials';
import { createBattleState, executeArenaRound, pickAutoCardUid, playCard, simulateFullBattle } from '../src/engine/battleEngine';

const path=resolve('output/v3/films');
const source=process.env.MYTHBORNE_CAST || 'casting-v3';
const prefix=process.env.MYTHBORNE_REALMS || 'realms';
if(![source,prefix].every(v=>/^[a-zA-Z0-9_-]+$/.test(v)))throw Error('Choose named fixture folders');
const showcase=process.env.MYTHBORNE_ENSEMBLES==='endgame';
const book=readFileSync(showcase?'docs/Mythborne-V5-Endgame.json':resolve(path,source,'gallery.json'),'utf8');
const seeds=[2719,3336,8923,15041,63101,605,9001,39157,482,2015,33777,65179];
const sets=[
  {key:'creation',name:'造化补天',floor:19,
    team:['nezha','sun_wukong','ao_bing','nuwa','tongtian','yang_jian'],
    relics:['dinghai_pearls','zhuxian_sword_map','merit_golden_lotus','fantian_yin'],
    pages:['art_spirit_breath','art_battle_drum','array_zhuxian','guard_dinghai']},
  {key:'west',name:'西行渡海',floor:11,
    team:['zhu_bajie','sun_wukong',null,'tang_sanzang','sha_wujing','guanyin'],
    relics:['shi_shen_spear','pangu_banner','yu_jing_bottle'],
    pages:['art_spirit_breath','art_battle_drum','array_zhuxian','guard_dinghai']},
  {key:'stars',name:'星火问天',floor:13,
    team:['jiang_ziya','fuxi',null,'shen_gongbao','hou_yi','laojun'],
    relics:['xuanyuan_sword','zhuxian_sword_map','luo_shu_hetu'],
    pages:['art_break_array','art_battle_drum','array_bagua','guard_qingxin']},
  {key:'storm',name:'雷部双雄',floor:14,
    team:['ao_bing','zhao_gongming',null,'wen_zhong','leizhenzi','yunxiao'],
    relics:['chaos_bell','dinghai_pearls','taiji_scroll'],
    pages:['art_spirit_breath','art_battle_drum','array_wuxing','guard_dinghai']},
  {key:'flame',name:'太虚劫火',floor:15,
    team:['xingtian','niu_mowang',null,'tieshan','hong_haier','nuwa'],
    relics:['kaiti_axe','ba_jiao_fan','merit_golden_lotus'],
    pages:['art_divine_focus','art_battle_drum','array_liangyi','guard_tishen']},
];

if(showcase) {
  const save=JSON.parse(book);
  sets.push({key:'endgame',team:save.formation,floor:save.endlessFloor});
}

function prepare(set){
  const save=JSON.parse(book);
  if(showcase)return {save,power:formationPower(save).total};
  save.playerName=set.name;
  save.endlessFloor=set.floor;
  save.clearedStages=save.clearedStages.filter(id=>!id.startsWith('endless-')||Number(id.slice(8))<set.floor);
  save.gold=120000;
  save.formation=set.team;
  save.deckScrolls=set.pages;
  save.equippedTreasures=Array.from({length:4},(_,i)=>set.relics[i]??null);
  if(set.pages.some(p=>!save.unlockedScrolls.includes(p)))throw Error('Unavailable scroll');
  const train=(kind,id,to,entry)=>{
    if(!entry || (entry.level<to&&!advanceGrowth(save,kind,id,to-entry.level)))throw Error(id);
  };
  const lineup=set.team.filter(Boolean);
  for(const id of lineup)train('deity',id,50,save.roster[id]);
  for(const id of set.relics)train('treasure',id,15,save.treasures[id]);
  const trials=[];
  for(const id of lineup){
    if(['sun_wukong','nezha','yang_jian'].includes(id)&&save.roster[id].awakened)continue; // from v3_film_cast
    if(save.roster[id].awakened)throw Error('Expected initial form: '+id);
    const trial=trialStage(id);
    for(const seed of seeds){
      const {winner,rounds}=simulateFullBattle(trial,save,seed);
      trials.push({id,seed,winner,rounds});
      save.totalBattles++;
      if(winner!=='player')continue;
      save.daoSource=trialStatus(save,id).cost; // staged rehearsal only
      if (!ascend(save,id,()=>true))throw Error('Not qualified: '+id);
      break;
    }
    if(!save.roster[id].awakened)throw Error('No trial won: '+id);
  }
  return {save,trials,power:formationPower(save).total};
}

function audition(set,save,seed){
  const stage=buildEndlessStage(set.floor);
  const {state}=createBattleState(stage,save,seed),events=[];
  for(let guard=0;guard<30 && state.phase!=='finished';guard++){
    for(let i=0;state.phase==='player_planning'&&i<8;i++){
      const uid=pickAutoCardUid(state);
      if(!uid)break;
      const result=playCard(state,uid);
      if(!result.ok)throw Error('Invalid plan');
      events.push(...result.events);
    }
    if(state.phase==='player_planning')events.push(...executeArenaRound(state));
  }
  if(!state.winner)throw Error('Battle did not finish');
  const casts=events.filter(e=>e.type==='cast').map(({deityId,skillKind,skillName})=>[deityId,skillKind,skillName]);
  const strong=casts.filter(c=>c[1]!=='basic'), special=strong.filter(c=>set.team.includes(c[0]));
  const featured=new Set(special.map(c=>c[0])), seen=new Set(special.map(c=>c[2]));
  const reactions=events.filter(e=>e.type==='element_reaction').map(e=>e.label);
  const returns=events.filter(e=>e.type==='heal'&&e.revive).length;
  const cards=state.totalCardsPlayed;
  const seconds=Math.round((casts.length-strong.length)*1.08+strong.length*3.25+cards*1.28+state.round*1.75);
  const ultHits=[];
  let actor;
  for(const event of events){
    if(event.type==='cast'){
      actor=event.deityId==='sun_wukong'&&event.skillKind==='ultimate'?event.casterUid:undefined;
      if(actor)ultHits.push([]);
    }
    if(actor&&event.type==='damage'&&event.sourceUid===actor&&!event.isReaction&&!event.isDot&&!event.isCounter)
      ultHits.at(-1).push([event.amount,event.targetUid,event.crit]);
  }
  const emphasis=set.key==='creation'
    ? ['sun_wukong','nuwa','nezha','tongtian'].filter(id=>featured.has(id)).length*25+10*ultHits.length
    : set.key==='west'||set.key==='stars'
    ? 50*Number(featured.size===5)+8*Number(strong.some(c=>c[0]==='boss_aobing'||c[0]==='boss_lijing'))
    : set.key==='storm'
    ? 7*Number(featured.has('wen_zhong'))+6*Number(featured.has('leizhenzi'))+Math.min(8,reactions.length)
        +9*Number(strong.some(c=>c[0]==='boss_wenzhong'))
    : 4*Number(featured.has('tieshan'))+7*Number(featured.has('hong_haier'))+10*Math.min(1,returns)
        +9*Number(strong.some(c=>c[0]==='boss_luohou'));
  const score=featured.size*12+seen.size*2+emphasis-Math.abs(seconds-95)*.25;
  return {seed,seconds,cards,casts,scene:stage.scene,winner:state.winner,rounds:state.round,stage:stage.id,
    featured:[...featured],returns,reactions,score,ultHits};
}

const only=process.env.MYTHBORNE_ENSEMBLES?.split(',')??sets.map(s=>s.key);
if(!only.length || only.some(key=>!sets.some(s=>s.key===key)))throw Error('Unknown ensemble');
for(const set of sets.filter(s=>only.includes(s.key))){
  const record=prepare(set),all=(showcase?[3201]:seeds).map(seed=>audition(set,record.save,seed));
  const winning=all.filter(s=>s.winner==='player'&&s.seconds<=200);
  const expect=winning.sort((a,b)=>b.score-a.score)[0];
  if(!expect)throw Error('No timely first clear '+set.key);
  const {stage,seed}=expect;
  const folder=resolve(path,prefix+'-'+set.key);
  mkdirSync(folder);
  const write=(name,data)=>writeFileSync(resolve(folder,name+'.json'),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
  write('auditions',all);
  write('cast',{stage,seed,...record,expect,realm:set.key});
  write('example',record.save);
  console.log(set.key,stage,seed,record.power,expect.seconds,expect.rounds,expect.cards,expect.featured,expect.returns,
    'revivals',expect.reactions.length,'reactions');
}
