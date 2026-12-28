import {buildSave} from './v61_sim/helpers.mjs';
import {writeFileSync} from 'node:fs';
const data=[];
for(const label of process.argv.slice(2)){
 const e=await import('../output/balance/'+label+'.mjs');
 for(const id of e.PLAYABLE_DEITY_IDS.filter(h=>e.DEITIES[h].role==='damage')){
  for(let n=0;n<100;n++){
   const save=buildSave(e,{formation:[null,null,null,null,id,null],treasures:[],scrolls:[]});
   const stage=e.buildEndlessStage(100+n);
   const {state}=e.createBattleState(stage,save,158763+n*19);
   const hero=state.units[0];
   const hp=hero.maxHp,atk=hero.atk;
   for(const u of state.units){
    if(u.team==='enemy'){
     u.maxHp=50000000;u.hp=n%2?15000000:50000000;
     u.atk=1;u.def=500+10*n;u.rage=n%3===0?0:50;
     u.statuses=[];
     if(n%2===0)u.statuses.push({id:'fixed',kind:'shield',turns:2,stacks:1,value:200000,sourceId:u.uid});
    }
   }
   hero.rage=100;
   e.executeArenaRound(state);
   data.push({label,id,n,hp,atk,d:hero.statsDealt});
  }
 }
}
writeFileSync('output/balance/strikes.json',JSON.stringify(data));
for(const id of new Set(data.map(x=>x.id))){
 const sum=label=>data.filter(x=>x.label===label&&x.id===id).reduce((v,x)=>v+x.d,0);
 console.log(id,process.argv.slice(2).map(t=>Math.round(100*(sum(t)/sum('before')-1))));
}
