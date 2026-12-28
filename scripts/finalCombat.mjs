import {build} from 'esbuild';
import {buildSave,mulberry32} from './v61_sim/helpers.mjs';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const bundle=async()=>{
 const b=await build({stdin:{contents:`
 export * from './scripts/v61_sim/engine_exports';
 export {recommendLineups} from './src/data/recommendedLineups';
 export {deityPower as livePower} from './src/engine/power';
 export {getSkillDescription,getPassiveDescription} from './src/data/deities';
 `,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false});
 return 'data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].contents).toString('base64')
};
const base={formation:[],treasures:[],scrolls:[]};
function metrics(r,u){
 return [+(r.winner==='player'),r.rounds,r.avgHpPct,...(u?[u.statsDealt,u.statsHealed,u.statsShielded,u.statsTaken,+u.alive,u.statsGuarded??0,u.statsAssist??0,u.statsControl??0]:[])];
}
if(!isMainThread){
 const e=await import(workerData.url);
 parentPort.on('message',j=>{
 const stage=e.buildEndlessStage(j.floor);
 const rows=[];
 if(j.team){
  for(const id of e.PLAYABLE_DEITY_IDS){
   if(j.team.includes(id))continue;
   const formation=j.team.slice();formation.splice(j.pos,0,id);
   const save=buildSave(e,{formation,treasures:j.relic,scrolls:j.scroll});
   const r=e.simulateFullBattle(stage,save,j.seed);
   const u=r.state.units.find(u=>u.team==='player'&&u.deityId===id);
   rows.push([id,...metrics(r,u)]);
  }
  assert.equal(rows.length,27);
 }else{
  for(const mode of ['meta_top','stage_counter','best_owned']){
   const rec=e.recommendLineups(buildSave(e,base),stage,mode);
   for(const {id,title,playable:p,substitutions} of rec){
    for(const [array,size,catalog] of [[p.formation,6,e.PLAYABLE_DEITY_IDS],[p.equippedTreasures,4,e.ALL_TREASURE_IDS],[p.deckScrolls,4,e.ALL_SCROLL_IDS]]){
      assert.ok(array.length===size&&new Set(array).size===size&&array.every(i=>catalog.includes(i)),JSON.stringify([id,p]));
    }
    const run=()=>metrics(e.simulateFullBattle(stage,Object.assign(buildSave(e,base),structuredClone(p)),j.seed));
    const score=run();
    if(j.n===0)assert.deepEqual(run(),score);
    rows.push({id,title,mode,p,score,substitutions});
   }
  }
 }
 parentPort.postMessage({...j,rows});
 });
}else{
 const url=await bundle(),e=await import(url);
 const all=buildSave(e,base);
 const roster=e.PLAYABLE_DEITY_IDS.map(id=>{
  const d=e.DEITIES[id],o=all.roster[id];
  const skills=[d.basic,d.ultimate,d.exclusive.skill].map(k=>[k.name,e.getSkillDescription(k,o.skillLv,true)]);
  return {id,name:d.name,role:d.role,power:e.livePower(o).total,stats:e.computeDeityStats(o),passive:e.getPassiveDescription(d.passive,true),skills,gift:e.AWAKENING_GIFTS[id]?.desc};
 }).sort((a,b)=>b.power-a.power);
 assert.equal(roster.length,32);
 const jobs=Array.from({length:144},(_,n)=>{
 const rng=mulberry32(1270448633+n*3581);
 const sample=(ids,k)=>{const a=ids.slice();return Array.from({length:k},()=>a.splice(Math.floor(rng()*a.length),1)[0])};
 return {n,team:sample(e.PLAYABLE_DEITY_IDS,5),pos:n%6,seed:Math.floor(rng()*1e8),floor:30+Math.floor(rng()*(n%2?150:120))+(n%2?120:0),relic:sample(e.ALL_TREASURE_IDS,4),scroll:sample(e.ALL_SCROLL_IDS,4)};
 });
 jobs.push(...Array.from({length:24},(_,n)=>({n,floor:[61,76,143,216,315,400][n%6]+Math.floor(n/6)*2,seed:140600343+n*6013})));
 const groups=[],lineups=[];
 await Promise.all(Array.from({length:4},()=>new Promise((ok,fail)=>{
 const w=new Worker(new URL(import.meta.url),{workerData:{url}});
 const send=()=>{if(jobs.length)w.postMessage(jobs.shift());else w.terminate().then(ok)};
 w.on('error',fail);w.on('message',g=>{
  const arr=g.team?groups:lineups;
  arr.push(g);
  if(arr.length%12===0)console.log('finished',groups.length,lineups.length);
  if(arr.length===144)writeFileSync('docs/final-roles.json',JSON.stringify({roster,groups:groups.sort((a,b)=>a.n-b.n)}));
  send()
 });send();
 })));
 writeFileSync('docs/final-lineups.json',JSON.stringify(lineups.sort((a,b)=>a.n-b.n)));
}
