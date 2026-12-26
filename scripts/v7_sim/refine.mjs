// Fixed before scoring. No power value enters assignment, pilot selection or combat.
import { build } from 'esbuild';
import { buildSave, mulberry32, REPO_ROOT } from '../v61_sim/helpers.mjs';
import { Worker, workerData, isMainThread } from 'node:worker_threads';
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { basename } from 'node:path';
const dir='output/refine/';
mkdirSync(dir,{recursive:true});
const [mode,tag]=process.argv.slice(2);
// On a revised checkout, use the actual pre-calibration formulas for 'old'.
// Only display code changed. Both variants run the identical combat engine.
const original={name:'v7-base',setup(ctx){
  ctx.onLoad({filter:/[\\/]engine[\\/](power|skillValue)\.ts$/},({path})=>({
    contents:execFileSync('git',['show','92a9496:src/engine/'+basename(path)],{cwd:REPO_ROOT}),loader:'ts'
  }));
}};
const engine=await build({plugins:['fit','test','basecheck'].includes(mode) ? [original] : [],entryPoints:[REPO_ROOT+'/scripts/v61_sim/engine_exports.ts'],bundle:true,format:'esm',platform:'node',write:false});
const e=await import('data:text/javascript;base64,'+Buffer.from(engine.outputFiles[0].contents).toString('base64'));
const pools={deity:e.PLAYABLE_DEITY_IDS,treasure:e.ALL_TREASURE_IDS,scroll:e.ALL_SCROLL_IDS};
const saveFor=({formation,treasures,scrolls,level})=>buildSave(e,{formation,treasures,scrolls,heroLevel:level,treasureLevel:level/2.5,awakenedMode:level===50?'all':'none'});
function rate(row){
  const s=saveFor(row),p=e.formationPower(s);
  return [p.total,p.bonds,p.resonance,row.kind==='team'?0:e.cardPower(s,row.kind,row.id).total];
}
function block(split,kind,level,i){
  const index=['deity','treasure','scroll','team'].indexOf(kind);
  const base=(split==='fit'?73100000:83900000)+index*1000000+level*10000+i*100;
  const rng=mulberry32(base);
  function sample(pool,n){
    const a=[...pool];
    for(let k=a.length-1;k>0;k--){
      const j=Math.floor(rng()*(k+1));
      [a[k],a[j]]=[a[j],a[k]];
    }
    return a.slice(0,n);
  }
  const fresh=()=>({formation:sample(pools.deity,6),treasures:sample(pools.treasure,4),scrolls:sample(pools.scroll,4)});
  const key=['formation','treasures','scrolls'][index];
  const core=fresh();
  const slot=i%(index===0?6:4);
  if(key)core[key][slot]=null;
  const ids=key?pools[kind].filter(id=>!core[key].includes(id)):Array.from({length:32},(_,k)=>k);
  const rows=ids.map(id=>({kind,level,i,id,...(key?{...core,[key]:core[key].map(v=>v??id)}:fresh())}));
  const saves=rows.map(saveFor);
  function fight(k,floor,seed){
    const {winner,state}=e.simulateFullBattle(e.buildEndlessStage(floor),saves[k],seed,'tactical');
    assert.equal(state.phase,'finished');
    const side=t=>state.units.filter(u=>u.team===t);
    const health=t=>side(t).reduce((s,u)=>s+(u.alive?u.hp:0),0)/side(t).reduce((s,u)=>s+u.maxHp,0);
    const allies=side('player');
    assert.equal(allies.length,6);
    const support=allies.reduce((a,u)=>a+u.statsHealed+u.statsShielded+(u.statsGuarded??0),0);
    return [+(winner==='player'),health('player')-health('enemy'),state.round,support];
  }
  // Six independent probes bracket the transition for this core.
  let lo=1,hi=level===50?152:55;
  for(let j=0;j<6;j++){
    const mid=(lo+hi)>>1;
    if(fight(Math.floor(rng()*rows.length),mid,base+1+j)[0])lo=mid;
    else hi=mid;
  }
  const floors=[.72,.9,1.06,1.26].map(r=>Math.max(1,Math.round(lo*r)));
  return rows.map((r,k)=>({...r,role:key?e.DEITIES[r.id]?.role:undefined,name:key?(e.DEITIES[r.id]??e.TREASURES[r.id]??e.SECRET_SCROLLS[r.id]).name:'',floors,base,
    old:rate(r),runs:floors.flatMap((f,n)=>[0,1].map(j=>fight(k,f,base+10+2*n+j)))}));
}
if(!isMainThread){
  const {jobs,part,path}=workerData;
  const data=jobs.flatMap(args=>block(...args));
  writeFileSync(path+part+'.json',JSON.stringify(data),{flag:'wx'});
}else if(mode==='basecheck'){
  for(const split of ['fit','test']){
    const rows=JSON.parse(readFileSync(dir+split+'.json'));
    for(const row of rows)assert.deepEqual(rate(row),row.old);
    console.log(split,rows.length,'original scores verified');
  }
}else if(mode==='verify'){
  const sample=JSON.parse(readFileSync(dir+'test.json'));
  let n=0;
  for(const d of sample){
    if(d.i!==0)continue;
    const s=saveFor(d);
    for(const j of [0,7]){
      const {winner,state}=e.simulateFullBattle(e.buildEndlessStage(d.floors[j>>1]),s,d.base+10+j,'tactical');
      const side=t=>state.units.filter(u=>u.team===t);
      const health=t=>side(t).reduce((sum,u)=>sum+(u.alive?u.hp:0),0)/side(t).reduce((sum,u)=>sum+u.maxHp,0);
      const support=side('player').reduce((a,u)=>a+u.statsHealed+u.statsShielded+(u.statsGuarded??0),0);
      assert.deepEqual([+(winner==='player'),health('player')-health('enemy'),state.round,support],d.runs[j]);
      n++;
    }
  }
  assert.equal(n,380);
  console.log(n,'unchanged');
}else if(mode==='score'){
  assert(/^[a-z0-9_-]+$/.test(tag??''));
  const data=['fit','test'].flatMap(split=>JSON.parse(readFileSync(dir+split+'.json')).map(row=>({...row,split,now:rate(row)})));
  writeFileSync(dir+tag+'.json',JSON.stringify(data),{flag:'wx'});
}else{
  assert(['fit','test'].includes(mode));
  const jobs=[];
  for(const level of [25,50])for(const kind of ['deity','treasure','scroll','team']){
    for(let i=0;i<(kind==='team'?10:mode==='fit'?30:18);i++)jobs.push([mode,kind,level,i]);
  }
  const path=dir+mode+'-',n=6;
  await Promise.all(Array.from({length:n},(_,part)=>new Promise((resolve,reject)=>{
    const w=new Worker(new URL(import.meta.url),{workerData:{part,path,jobs:jobs.filter((_,i)=>i%n===part)}});
    w.on('error',reject).on('exit',c=>c?reject(c):resolve());
  })));
  const data=Array.from({length:n},(_,k)=>JSON.parse(readFileSync(path+k+'.json'))).flat();
  writeFileSync(dir+mode+'.json',JSON.stringify(data),{flag:'wx'});
  console.log(mode,jobs.length,data.length*8);
}
