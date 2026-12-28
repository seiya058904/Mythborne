import {build} from 'esbuild';
import {buildSave} from './v61_sim/helpers.mjs';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {readFileSync,writeFileSync} from 'node:fs';

const load=key=>JSON.parse(readFileSync('docs/'+key+'.json','utf8'));
const groups=[...load('roleFinal'),...load('roleHoldout')];
const id='tongtian';
const attack=isMainThread ? process.argv.includes('--attack') : workerData.attack;
const options=attack?[1,1.3,1.45,1.6,1.75]:[1,1.15,1.30,1.50];
if(!isMainThread){
 const engine=await import(workerData.url);
 const rows=[];
 for(const g of groups.filter(g=>g.n%10===workerData.i&&!g.team.includes(id))){
  const formation=g.team.slice();formation.splice(g.pos,0,id);
  const save=buildSave(engine,{formation,treasures:g.relic,scrolls:g.scroll});
  const stage=engine.buildEndlessStage(g.floor);
  const base=g.rows.find(r=>r[0]===id);
  for(const hp of options){
   globalThis.probe=hp;
   const r=engine.simulateFullBattle(stage,save,g.seed);
   const hero=r.state.units.find(u=>u.team==='player'&&u.deityId===id);
   const score=r.winner==='player'?1-r.rounds/100:0;
   if(hp===1&&(base[1]!==score||base[3]!==hero.statsDealt))throw Error('Baseline mismatch '+g.n);
   rows.push([g.n,hp,score,r.rounds,+hero.alive,hero.statsDealt]);
  }
 }
 parentPort.postMessage(rows);
}else{
 const b=await build({entryPoints:['scripts/v61_sim/engine_exports.ts'],bundle:true,format:'esm',platform:'node',write:false,plugins:[{name:'probe',setup(b){
  b.onLoad({filter:/progression\.ts$/},({path})=>{
   let src=readFileSync(path,'utf8').replace('tongtian:1.32','tongtian:1.15').replace(' * vitality);',');');
   if(attack)src=src.replace('awakenedAttack[owned.id] ?? 1',"owned.id==='tongtian'&&globalThis.probe!==1?globalThis.probe:(awakenedAttack[owned.id] ?? 1)");
   const needle='stats.hp * healthScale(owned.id)';
   if(!src.includes(needle))throw Error('Check stat source');
   const factor=attack?'(globalThis.probe===1?1:1.3)':'globalThis.probe';
   return {loader:'ts',contents:src.replace(needle,needle+" * (owned.awakened && owned.id==='tongtian' ? "+factor+" : 1)")};
  });
 }}]});
 const url='data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].contents).toString('base64');
 const rows=(await Promise.all(Array.from({length:10},(_,i)=>new Promise((ok,fail)=>{
 const w=new Worker(new URL(import.meta.url),{workerData:{url,i,attack}});w.on('message',ok);w.on('error',fail);
 })))).flat().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 writeFileSync(attack?'docs/tongAtk.json':'docs/tongHp.json',JSON.stringify(rows));
 const mean=a=>a.reduce((n,x)=>n+x,0)/a.length;
 for(const hp of options){
 const scores={};
 const samples=rows.filter(r=>r[1]===hp);
 for(const g of groups){
 const current=samples.find(r=>r[0]===g.n);
 const v=g.rows.map(r=>[r[0],r[0]===id?current[2]:r[1]]);
 const m=mean(v.map(r=>r[1]));
 for(const [who,score] of v)(scores[who]??=[]).push(score-m);
 }
 const rank=Object.keys(scores).sort((a,b)=>mean(scores[b])-mean(scores[a]));
 const flips=[0,0];
 for(const row of samples){const base=groups[row[0]].rows.find(r=>r[0]===id);if(!!base[1]!==!!row[2])flips[+!!base[1]]++}
 console.log(hp,samples.length,rank.indexOf(id)+1,mean(scores[id]),samples.filter(r=>r[2]).length,mean(samples.map(r=>r[4])),flips,mean(samples.map(r=>r[5])));
 }
}
