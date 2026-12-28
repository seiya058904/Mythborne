// Replay every preset that entered turn 31 and count actual environmental hits.
import {build} from 'esbuild';
import {buildSave} from './v61_sim/helpers.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const b=await build({stdin:{contents:"export * from './scripts/v61_sim/engine_exports';export {tuckCard} from './src/engine/battleEngine';export {PLAYS_PER_ROUND} from './src/engine/handRules'",resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',write:false});
const e=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].contents).toString('base64'));
const data=JSON.parse(readFileSync('docs/final-lineups.json','utf8'));
const rows=[];
for(const j of data)for(const r of j.rows){
 if(r.score[1]<31)continue;
 const save=Object.assign(buildSave(e,{formation:[],treasures:[],scrolls:[]}),r.p);
 const {state}=e.createBattleState(e.buildEndlessStage(j.floor),save,j.seed);
 const thunder=[];
 while(state.phase!=='finished'){
  if(state.round>100)throw Error('round limit');
  while(state.phase==='player_planning'&&state.cardsPlayedThisRound<e.PLAYS_PER_ROUND){
   const {tuckUid,sequence}=e.planAutoTurn(state);
   if(tuckUid&&e.tuckCard(state,tuckUid).ok)continue;
   if(!sequence[0]||!e.playCard(state,sequence[0]).ok)break;
  }
  const round=state.round;
  if(state.phase==='player_planning'&&e.executeArenaRound(state).some(ev=>ev.type==='damage'&&ev.sourceUid==='env'&&ev.bonusLabel==='雷劫'))thunder.push(round);
 }
 assert.deepEqual([+(state.winner==='player'),state.round],r.score.slice(0,2));
 rows.push({id:r.id,mode:r.mode,floor:j.floor,seed:j.seed,thunder});
}
writeFileSync('docs/final-thunder.json',JSON.stringify(rows));
