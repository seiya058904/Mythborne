import {build} from 'esbuild';
import {buildSave} from './v61_sim/helpers.mjs';
import {writeFileSync} from 'node:fs';
const b=await build({stdin:{contents:"export * from './scripts/v61_sim/engine_exports';export {tuckCard} from './src/engine/battleEngine';export {PLAYS_PER_ROUND} from './src/engine/handRules'",resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',write:false});
const e=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].contents).toString('base64'));
const rows=[];
for(const tank of ['pangu','donghuang','ao_bing'])for(let n=0;n<48;n++)for(const rear of [false,true]){
 const floor=[64,76,145,230,330,400][n%6]+Math.floor(n/6);
 const formation=['nuwa',tank,'hongjun','yuanshi','laojun','luohou'];
 if(rear)[formation[2],formation[4]]=[formation[4],formation[2]];
 const save=buildSave(e,{formation,treasures:['kaiti_axe','annihilation_mill','jade_disc_fate','chaos_bell'],scrolls:['art_divine_focus','art_battle_drum','array_jiuqu','art_weak_curse']});
 const {state}=e.createBattleState(e.buildEndlessStage(floor),save,571339+n*907);
 const hero=state.units.find(u=>u.deityId==='hongjun'&&u.team==='player');
 let tier=hero.daoStacks,peak=0,casts=0,drops=0;
 while(state.phase!=='finished'){
  if(state.round>100)throw Error('round limit');
  while(state.phase==='player_planning'&&state.cardsPlayedThisRound<e.PLAYS_PER_ROUND){
   const {tuckUid,sequence}=e.planAutoTurn(state);
   if(tuckUid&&e.tuckCard(state,tuckUid).ok)continue;
   if(!sequence[0]||!e.playCard(state,sequence[0]).ok)break;
  }
  if(state.phase==='player_planning')for(const ev of e.executeArenaRound(state)){
   if(ev.type==='status'&&ev.targetUid===hero.uid&&ev.daoStacksAfter){
    if(tier>ev.daoStacksAfter)drops++;
    tier=ev.daoStacksAfter;
   }
   if(ev.type==='cast'&&ev.casterUid===hero.uid){casts++;if(tier===5)peak++}
  }
 }
 rows.push({tank,n,floor,rear,peak,casts,drops,round:state.round,win:+(state.winner==='player')});
}
writeFileSync('output/tank/dao.json',JSON.stringify(rows));
