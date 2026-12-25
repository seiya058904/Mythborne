// Run under vite-node against either checkout. Uses real seed, deck, turn AI and
// ending conditions. Damage is capped at the life and shield actually removed.
import { readFileSync } from 'node:fs';
import { buildEndlessStage } from '../src/data/campaign';
import { createBattleState, pickAutoCardUid, playCard, executeArenaRound } from '../src/engine/battleEngine';
import { ROUND_LIMIT } from '../src/engine/limits';

const save=JSON.parse(readFileSync('docs/Mythborne-V5-Endgame.json','utf8'));
for (const a of Object.values(save.roster)) a.awakened=true;
const lineups=[
  ['pangu','xingtian','sun_wukong','hou_yi','laojun','baize'],
  ['ao_bing','zhu_bajie','niu_mowang','leizhenzi','wen_zhong','guanyin'],
  ['nezha','sha_wujing','zhao_gongming','hong_haier','yunxiao','tang_sanzang'],
  ['pangu','niu_mowang','sun_wukong','tongtian','fuxi','yang_jian'],
  ['xingtian','ao_bing','nezha','yuanshi','nuwa','tieshan'],
];
const rows=[];
for (let n=0;n<60;n++) for(const seed of [317,3201]){
  const floor=n+13,stage=buildEndlessStage(floor);
  const j=(n+Math.floor(n/5)+(seed===317?0:2))%5;
  const config={...save,formation:lineups[j],equippedTreasures:save.presets[j%3].treasures,deckScrolls:save.presets[j%3].deckScrolls};
  const {state}=createBattleState(stage,config,seed);
  const enemies=state.units.filter(u=>u.team==='enemy');
  const boss=enemies.find(u=>u.isBoss),followers=enemies.filter(u=>!u.isBoss);
  let survival=0,casts=0,ults=0,pressure=0,strikes=0;
  const collect=events=>{
    for (const e of events) {
      if(e.type==='cast' && followers.some(u=>u.uid===e.casterUid)){
        casts++;if(e.skillKind==='ultimate')ults++;
      }
      if(e.type==='damage' && enemies.some(u=>u.uid===e.sourceUid)) {
        pressure+=e.amount+e.shieldAbsorbed;
        if(followers.some(u=>u.uid===e.sourceUid))strikes+=e.amount+e.shieldAbsorbed;
      }
    }
  };
  for(let r=0;r<ROUND_LIMIT && !state.winner;r++){
    for(let i=0;i<8 && state.phase==='player_planning';i++){
      const uid=pickAutoCardUid(state);
      if(!uid)break;
      collect(playCard(state,uid).events);
    }
    if(state.phase==='player_planning') collect(executeArenaRound(state));
    if(!r) survival=followers.filter(u=>u.alive).length/followers.length;
  }
  if(!state.winner||!Number.isFinite(pressure))throw Error(floor+' '+seed);
  const sum=key=>followers.reduce((s,u)=>s+(u[key]??0),0);
  rows.push({floor,j,seed,survival,boss:boss.maxHp,followers:sum('maxHp'),count:followers.length,casts,ults,
    strikes,dealt:sum('statsDealt'),guarded:sum('statsGuarded'),restored:sum('statsHealed'),
    assist:sum('statsAssist'),control:sum('statsControl'),
    contributed:sum('statsDealt')+sum('statsGuarded')+sum('statsHealed'),rounds:state.round,
    damage:pressure,perRound:pressure/state.round,won:Number(state.winner==='player'),phase:boss.bossPhase});
}
console.log(JSON.stringify(rows));
