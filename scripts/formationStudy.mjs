import {build} from 'esbuild';
import {buildSave} from './v61_sim/helpers.mjs';
import {writeFileSync} from 'node:fs';
const b=await build({stdin:{contents:"export * from './scripts/v61_sim/engine_exports';export {tuckCard} from './src/engine/battleEngine';",resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false});
const e=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].contents).toString('base64'));

const teams=[
 ['单坦',['laojun','donghuang','nuwa','tongtian','hongjun','luohou']],
 ['双坦',['pangu','donghuang','nuwa','tongtian','hongjun','luohou']],
 ['三坦',['pangu','donghuang','sha_wujing','tongtian','hongjun','luohou']],
 ['输出前置',['tongtian','donghuang','nuwa','laojun','hongjun','luohou']],
 ['坦克侧翼',['donghuang','laojun','nuwa','tongtian','hongjun','luohou']]
];
const list=[],results=[];
for(const [name,formation] of teams){
 const s=buildSave(e,{formation,treasures:['qian_kun_ding','zi_jin_gourd','jade_disc_fate','chaos_bell'],scrolls:['array_liangyi','art_golden_elixir','art_shift_formation','art_divine_focus']});
 for(const f of [...Array.from({length:20},(_,i)=>60+i),...Array.from({length:15},(_,i)=>201+10*i),...Array.from({length:15},(_,i)=>204+10*i)]){
  const {state}=e.createBattleState(e.buildEndlessStage(f),s,7134411+f*383);
  for(let round=1;!state.winner&&round<=50;round++){
   while(state.phase==='player_planning'&&state.cardsPlayedThisRound<3){
    const {tuckUid,sequence}=e.planAutoTurn(state);
    if(tuckUid&&e.tuckCard(state,tuckUid).ok)continue;
    if(!sequence[0]||!e.playCard(state,sequence[0]).ok)break;
   }
   if(state.winner)break;
   const front=new Set(state.units.filter(u=>u.team==='player'&&u.slot<3).map(u=>u.uid));
   const take=[0,0],loss=[0,0],casts=[];
   let cast;
   for(const ev of e.executeArenaRound(state)){
    if(ev.type==='cast'){
     cast=undefined;
     if(ev.skillKind==='ultimate'&&e.DEITIES[ev.deityId].ultimate.target==='all_enemies'&&state.units.some(u=>u.uid===ev.casterUid&&u.team==='enemy')){
      cast={id:ev.deityId,uid:ev.casterUid,n:ev.targetUids.length,take:[0,0],loss:[0,0]};
      casts.push(cast);
     }
    }
    if(ev.type!=='damage'||!state.units.some(u=>u.uid===ev.targetUid&&u.team==='player'))continue;
    const k=front.has(ev.targetUid)?0:1;
    take[k]+=ev.effective+ev.shieldAbsorbed;loss[k]+=ev.effective;
    if(cast&&cast.uid===ev.sourceUid&&!ev.isCounter&&!ev.isDot&&!ev.isReaction&&!ev.isTrue){
     cast.take[k]+=ev.effective+ev.shieldAbsorbed;cast.loss[k]+=ev.effective;
    }
   }
   for(const c of casts)list.push([name,f,round,c.id,c.n,...c.take,...c.loss,...take,...loss]);
  }
  results.push([name,f,state.winner,state.round]);
 }
 console.log(name,results.filter(r=>r[0]===name&&r[2]==='player').length);
}
const rows=list.filter(r=>r[1]>200&&r[4]===6&&r[5]+r[6]>0);
const rounds=[...new Map(rows.map(r=>[r.slice(0,3).join(),r])).values()];
for(const k of [5,7,9,11]){
 const sample=k>=9?rounds:rows;
 const total=i=>sample.reduce((sum,r)=>sum+r[i],0);
 console.log(k,sample.length,total(k)/sample.length,total(k+1)/sample.length,total(k)/(total(k)+total(k+1)));
}
console.log(rows.find(r=>r[5]>30000&&r[6]>4000&&r[6]<12000));
writeFileSync('docs/formationStudy.json',JSON.stringify({list,results}));
