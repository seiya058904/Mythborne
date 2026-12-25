// Deterministic field check, not an input to the displayed rating.
// Use SURVIVAL=45 or 50 to compare support swaps with a single offensive relic.
import { readFileSync } from 'node:fs';
import { PLAYABLE_DEITY_IDS, DEITIES } from '../src/data/deities';
import { deityAspect } from '../src/data/apotheosis';
import { buildEndlessStage } from '../src/data/campaign';
import { deityPower, formationPower } from '../src/engine/power';
import { simulateFullBattle } from '../src/engine/battleEngine';
import { ROUND_LIMIT } from '../src/engine/limits';

const rosterSave=JSON.parse(readFileSync('docs/Mythborne-V5-Endgame.json','utf8'));
for(const u of Object.values(rosterSave.roster)) u.awakened=true;
const trials=[];
const partners=[
  ['pangu','xingtian','sun_wukong','hou_yi','laojun','baize'],
  ['ao_bing','zhu_bajie','niu_mowang','leizhenzi','wen_zhong','guanyin'],
  ['nezha','sha_wujing','zhao_gongming','hong_haier','yunxiao','tang_sanzang'],
  ['pangu','niu_mowang','sun_wukong','tongtian','fuxi','yang_jian'],
  ['xingtian','ao_bing','nezha','yuanshi','nuwa','tieshan'],
];
const seeds=[317,1297,3201,7589];
// Hold the rest of the team and the deck fixed. With a single offensive
// relic, emergency support gets a chance to matter before a timeout.
if(process.env.SURVIVAL){
  const level=Number(process.env.SURVIVAL);
  if(![45,50].includes(level))throw Error('SURVIVAL expects 45 or 50');
  const teams=[
    ['xingtian','sun_wukong','niu_mowang','hou_yi',null,'wen_zhong'],
    ['nezha','sun_wukong','niu_mowang','hong_haier',null,'tongtian'],
    ['xingtian','zhu_bajie','zhao_gongming','leizhenzi',null,'wen_zhong'],
  ];
  const choices=['nuwa','baize','guanyin','tang_sanzang','laojun','fuxi','jiang_ziya','yunxiao','shen_gongbao',null];
  for(const u of Object.values(rosterSave.roster)){
    u.level=level;
    u.awakened=level>=50||!['sun_wukong','yang_jian','nezha'].includes(u.id);
  }
  for(const team of teams)for(const floor of [21,25,28,30,31,32,33,34,35,38,41,43,45,48,50,53]){
    for(const hero of choices)for(const seed of [317,7589]){
      const save={...rosterSave,formation:team.with(4,hero),equippedTreasures:['jin_jiao_scissors'],
        deckScrolls:['art_spirit_breath','art_battle_drum','art_break_array','art_divine_focus']};
      const {state,winner,rounds,avgHpPct}=simulateFullBattle(buildEndlessStage(floor),save,seed);
      const players=state.units.filter(u=>u.team==='player');
      if(!state.winner||rounds>ROUND_LIMIT||players.length!==5+Number(!!hero))throw Error(hero+' '+floor);
      const u=players.find(u=>u.deityId===hero);
      trials.push({team:save.formation,hero,floor,seed,won:winner==='player',rounds,hp:avgHpPct,
        alive:players.filter(u=>u.alive).length,guarded:u?.statsGuarded??0,assist:u?.statsAssist??0,control:u?.statsControl??0});
    }
  }
  console.log(JSON.stringify(trials));
}else{
  const ratings=PLAYABLE_DEITY_IDS.map(id=>{
    const hero=rosterSave.roster[id];
    const front=['tank','warrior'].includes(DEITIES[id].role);
    partners.forEach((team,j)=>{
      const seat=team.includes(id)?team.indexOf(id):front?1:4;
      const formation=team.with(seat,id);
      const save={...rosterSave,formation,equippedTreasures:rosterSave.presets[j%3].treasures,deckScrolls:rosterSave.presets[j%3].deckScrolls};
      const power=formationPower(save).total;
      for(const seed of seeds){
        const floor=Number(process.env.START_FLOOR??41)+j+10*seeds.indexOf(seed);
        const {state,winner,rounds,avgHpPct}=simulateFullBattle(buildEndlessStage(floor),save,seed);
        const u=state.units.find(a=>a.team==='player'&&a.deityId===id);
        if(!u||!state.winner||state.units.some(a=>!Number.isFinite(a.hp)||a.hp<0||a.hp>a.maxHp||a.rage<0||a.rage>100||a.statuses.some(s=>s.stacks>({duel:4,heartlink:3,reserve:3}[s.kind]??Infinity))))throw Error(id+' '+floor);
        trials.push({id,seat,formation,floor,seed,power,winner,rounds,avgHpPct,dealt:u.statsDealt,healed:u.statsHealed,
          alive:state.units.filter(v=>v.team==='player'&&v.alive).length,
          guarded:u.statsGuarded??0,assisted:u.statsAssist??0,control:u.statsControl??0});
      }
    });
    return {id,name:DEITIES[id].name,tier:deityAspect(id,true).tier,initial:deityPower({...hero,awakened:false}).total,...deityPower(hero)};
  });
  console.log(JSON.stringify({ratings,trials}));
}
