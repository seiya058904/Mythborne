import {build} from 'esbuild';
import {buildSave,mulberry32} from './v61_sim/helpers.mjs';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {writeFileSync,readFileSync} from 'node:fs';
const [label='check',count='60',offset='0']=process.argv.slice(2);
const bundle=async()=>{const b=await build({stdin:{contents:"export * from './scripts/v61_sim/engine_exports';export {PEAK_DEITY_POWER as official} from './src/engine/peakPowerCalibration'",resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false});return 'data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].contents).toString('base64')};
if(!isMainThread){
 const e=await import(workerData.url);
 parentPort.on('message',j=>{
 const rows=[];
 for(const id of e.PLAYABLE_DEITY_IDS){
 if(j.team.includes(id))continue;
 if(j.rows && id!=='tongtian' && !j.team.includes('tongtian')){
   rows.push(j.rows.find(row=>row[0]===id));
   continue;
 }
 const formation=j.team.slice();formation.splice(j.pos,0,id);
 const save=buildSave(e,{formation,treasures:j.relic,scrolls:j.scroll});
 const r=e.simulateFullBattle(e.buildEndlessStage(j.floor),save,j.seed);
 const u=r.state.units.find(u=>u.team==='player'&&u.deityId===id);
 rows.push([id,r.winner==='player'?1-r.rounds/100:0,r.rounds,u.statsDealt,u.statsHealed,u.statsShielded,u.statsTaken,+u.alive]);
 }
 parentPort.postMessage({...j,rows});
 });
}else{
 const url=await bundle(),e=await import(url);
 // The two prior batches are valid only when Tongtian is the sole gameplay change.
 const jobs=process.argv.includes('--tong-only')
 ? ['roleFinal','roleHoldout'].flatMap(key=>JSON.parse(readFileSync('docs/'+key+'.json','utf8')))
 : Array.from({length:+count},(_,i)=>{
 const n=i+Number(offset),rng=mulberry32(481331+n*1433);
 const sample=(ids,k)=>{const a=ids.slice();return Array.from({length:k},()=>a.splice(Math.floor(rng()*a.length),1)[0])};
 return {n,team:sample(e.PLAYABLE_DEITY_IDS,5),pos:n%6,seed:Math.floor(rng()*1e8),floor:30+Math.floor(rng()*(n%2?150:120))+(n%2?120:0),relic:sample(e.ALL_TREASURE_IDS,4),scroll:sample(e.ALL_SCROLL_IDS,4)};
 });
 let groups=[];
 if(label==='read')groups=JSON.parse(readFileSync(count,'utf8'));
 else{
 await Promise.all(Array.from({length:10},()=>new Promise((ok,fail)=>{
 const w=new Worker(new URL(import.meta.url),{workerData:{url}});
 const send=()=>{if(jobs.length)w.postMessage(jobs.shift());else w.terminate().then(ok)};
 w.on('error',fail);w.on('message',g=>{groups.push(g);send()});send();
 })));
 groups.sort((a,b)=>a.n-b.n);
 writeFileSync('docs/'+label+'.json',JSON.stringify(groups));
 }
 const ids=Object.keys(e.official).sort((a,b)=>e.official[b]-e.official[a]);
 const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
 const scores=ids.map((id,i)=>{
 const diffs=groups.flatMap(g=>{const a=g.rows.find(r=>r[0]===id);return a?[a[1]-mean(g.rows.map(r=>r[1]))]:[]});
 return {id,i,d:mean(diffs),n:diffs.length};
 }).sort((a,b)=>b.d-a.d);
 console.log('rho',1-6*scores.reduce((s,v,i)=>s+(v.i-i)**2,0)/(32*1023),'wins',mean(groups.map(g=>mean(g.rows.map(r=>+(r[1]>0))))));
 console.log(scores.map((r,k)=>[k+1,r.id,r.i+1,(r.d*100).toFixed(1)].join(' ')).join('\n'));
}
