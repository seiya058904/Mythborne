// Paired substitution study. node scripts/v72_matrix.mjs name seed blocks [revision]
import {build} from 'esbuild';
import {buildSave,mulberry32,REPO_ROOT,resolveStage} from './v61_sim/helpers.mjs';
import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {relative} from 'node:path';
import assert from 'node:assert/strict';

const [name,seed,blocks,revision] = process.argv.slice(2);
const dir='output/v72';
const sum=xs=>xs.reduce((a,b)=>a+b,0);
if(isMainThread) {
  assert(/^[-\w]+$/.test(name) && +seed>0 && +blocks>0);
  mkdirSync(dir,{recursive:true});
  const {outputFiles}=await build({stdin:{contents:'export * from "./scripts/v61_sim/engine_exports"',resolveDir:REPO_ROOT},
    write:false,bundle:true,platform:'node',format:'esm',plugins:revision?[{name:'snapshot',setup(b){
      b.onLoad({filter:/[\\/]src[\\/].*\.ts$/},({path})=>({loader:'ts',contents:revision==='v72-local'
        ?readFileSync('output/v721/'+relative(REPO_ROOT,path),'utf8')
        :execFileSync('git',
        ['show',revision+':'+relative(REPO_ROOT,path).replaceAll('\\','/')])}));
    }}]:[]});
  const url='data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64');
  const e=await import(url),rng=mulberry32(+seed);
  function pick(a,n){
    const options=[...a];
    return Array.from({length:n},()=>options.splice(Math.floor(rng()*options.length),1)[0]);
  }
  const jobs=Array.from({length:+blocks},(_,i)=>{
    const level=[25,40,50][i%3], slot=Math.floor(i/3)%6;
    const allies=pick(e.PLAYABLE_DEITY_IDS,5).sort((a,b)=>+['tank','warrior'].includes(e.DEITIES[b].role)- +['tank','warrior'].includes(e.DEITIES[a].role));
    const stage=Math.round([15,38,65][i%3]*(.55+rng()*1.12));
    return {i,level,slot,allies,stage,seed:Math.floor(1e9*rng()),treasures:pick(e.ALL_TREASURE_IDS,4),scrolls:pick(e.ALL_SCROLL_IDS,4)};
  });
  // Optional replay when a single hero changes. Only reuse a fight if
  // neither side can field that hero (boss_luohou is a different unit).
  const prior=process.env.MYTH_REPLAY_FROM || process.env.MYTH_LUOHOU_FROM;
  const changed=process.env.MYTH_REPLAY_HERO || 'luohou';
  if(prior){
    assert(e.PLAYABLE_DEITY_IDS.includes(changed));
    const source=JSON.parse(readFileSync(dir+'/'+prior+'.json','utf8'));
    assert.equal(source.length,jobs.length);
    for(const job of jobs){
      const {runs,...inputs}=source[job.i];
      assert.deepEqual(inputs,job);
      if(!job.allies.includes(changed) && !resolveStage(e,job.stage).enemies.some(x=>x.deityId===changed))
        job.previous=Object.fromEntries(runs.filter(r=>r.id!==changed).map(r=>[r.id,r]));
    }
    console.log('reused',jobs.reduce((n,j)=>n+Object.keys(j.previous??{}).length,0));
  }
  const start=Date.now(),rows=[];
  let idx=0;
  await Promise.all(Array.from({length:Math.min(jobs.length,Number(process.env.MYTH_WORKERS||9))},()=>new Promise((resolve,reject)=>{
    const worker=new Worker(new URL(import.meta.url),{workerData:url});
    worker.on('message',r=>{rows[r.i]=r;worker.postMessage(jobs[idx++]??null)})
      .on('exit',code=>code?reject(Error('worker '+code)):resolve()).on('error',reject);
    worker.postMessage(jobs[idx++]);
  })));
  const runs=rows.flatMap(row=>row.runs);
  console.log(name,runs.length,sum(runs.map(r=>r.win)),'wins', (Date.now()-start)/1000,'s');
  writeFileSync(dir+'/'+name+'.json',JSON.stringify(rows),{flag:'wx'});
} else {
  const e=await import(workerData);
  parentPort.on('message',job=>{
    if(!job)return parentPort.close();
    const {allies,slot,level,treasures,scrolls,stage,seed}=job;
    const runs=e.PLAYABLE_DEITY_IDS.filter(id=>!allies.includes(id)).map(id=>{
      if(job.previous?.[id])return job.previous[id];
      const formation=allies.slice();
      formation.splice(slot,0,id);
      const s=buildSave(e,{formation,treasures,scrolls,heroLevel:level,treasureLevel:Math.floor(level*.4),awakenedMode:level===50?'all':'none'});
      const {state,winner,rounds}=e.simulateFullBattle(resolveStage(e,stage),s,seed,'tactical');
      const u=state.units.find(u=>u.deityId===id&&u.team==='player');
      assert(state.phase==='finished' && u && s.formation[slot]===id && rounds<=e.SIMULATION_ROUND_GUARD);
      const health=team=>sum(state.units.filter(x=>x.team===team).map(x=>x.alive?x.hp/x.maxHp:0))/6;
      return {id,name:e.DEITIES[id].name,role:e.DEITIES[id].role,power:e.assess(s.roster[id]).total,win:+(winner==='player'),
        margin:+(health('player')-health('enemy')).toFixed(4),rounds,alive:+u.alive,damage:u.statsDealt,heal:u.statsHealed,
        shield:u.statsShielded,guard:u.statsGuarded??0,assist:u.statsAssist??0,control:u.statsControl??0,casts:u.exclusiveCasts};
    });
    const {previous,...inputs}=job;
    parentPort.postMessage({...inputs,runs});
  });
}
