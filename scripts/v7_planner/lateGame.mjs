// Run once per revision. Supply a previous JSON file to compare identical cases.
// node scripts/v7_planner/lateGame.mjs baseline [previous.json]
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import {readFileSync, mkdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads';
import {REPO_ROOT,buildSave,resolveStage} from '../v61_sim/helpers.mjs';
import {kit} from '../v7_sim/rankSets.mjs';
import assert from 'node:assert/strict';

const words=s=>s.split(' ');
const attack=['kaiti_axe annihilation_mill jade_disc_fate chaos_bell','art_divine_focus art_battle_drum array_jiuqu art_break_array'];
const cases=[];
function sample(group,level,stages,rows) {
  for(const [formation,treasures,scrolls] of rows) for(const stage of stages) {
    for(const seed of [781049,781207,781457,781607,781919,782029]) {
      cases.push({group,stage,seed,spec:{formation:words(formation),treasures:words(treasures),
        scrolls:words(scrolls),heroLevel:level,treasureLevel:Math.ceil(level*.4),awakenedMode:level===50?'all':'none'}});
    }
  }
}
const groups=kit.map(([,f,,t,s])=>[f,t,s]);
sample('主线与开局',12,['2-3','3-3','4-2','4-3','5-3',1],groups);
sample('初相成长',25,[5,11,16,20,23,26,29,33],groups);
sample('证道常规',50,[31,39,45,51,57,64,71,76],groups);
const finish=[119,127,138,143,150,155,161,168,178,190,201,213];
for(const first of ['nuwa','luohou']) {
  const f=first+' pangu hongjun tongtian yuanshi laojun';
  sample(first==='nuwa'?'女娲高层':'罗睺高层',50,finish,[[f,...attack],[f,...groups[0].slice(1)]]);
}
sample('双祖变阵',50,[82,91,105,113,127,134,149,163],[
  ['donghuang pangu luohou hongjun tongtian nuwa',...attack],
  ['xifang luohou pangu laojun hongjun yuhuang',...attack],
  ['kunpeng pangu donghuang hongjun luohou wen_zhong',...groups[2].slice(1)],
]);
if(isMainThread){
  const [, ,tag,prior,engine]=process.argv;
  assert(/^[a-z0-9_-]+$/i.test(tag??''));
  const out=join(REPO_ROOT,'output/v7/planner/late');
  mkdirSync(out,{recursive:true});
  const contents=engine?readFileSync(engine):(await build({absWorkingDir:REPO_ROOT,entryPoints:['scripts/v61_sim/engine_exports.ts'],
    bundle:true,format:'esm',write:false,platform:'node',target:'node24'})).outputFiles[0].contents;
  const sha=createHash('sha256').update(contents).digest('hex');
  const workers=4;
  const start=Date.now();
  const runs=await Promise.all(Array.from({length:workers},(_,index)=>new Promise((resolve,reject)=>{
    const w=new Worker(new URL(import.meta.url),{workerData:{contents,index,workers}});
    w.on('error',reject).on('message',resolve).on('exit',code=>{if(code)reject(new Error('Worker '+code))});
  })));
  const results=runs.flat().sort((a,b)=>a.i-b.i);
  const base=prior?JSON.parse(readFileSync(prior,'utf8')):null;
  if(base)assert.deepStrictEqual(cases,base.cases);
  const summary={};
  for(const key of [...new Set(cases.map(q=>q.group)),'合计']) {
    const list=results.filter(x=>key==='合计'||cases[x.i].group===key);
    const sum=fn=>list.reduce((n,r)=>n+Number(fn(r)),0);
    const old=x=>base.results[x.i].won;
    summary[key]={n:list.length,wins:sum(r=>r.won),timeouts:sum(r=>r.timeout),
      ...(base?{old:sum(old),gain:sum(r=>r.won&&!old(r)),loss:sum(r=>!r.won&&old(r))}:{}),
      rounds:+(sum(r=>r.rounds)/list.length).toFixed(2)};
  }
  assert.equal(results.length,cases.length);
  console.log(sha,Date.now()-start,summary);
  writeFileSync(join(out,tag+'.json'),JSON.stringify({sha,cases,results,summary,baseline:base?.sha}));
}else{
  const {contents,index,workers}=workerData;
  const e=await import('data:text/javascript;base64,'+Buffer.from(contents).toString('base64'));
  const runs=[];
  for(let i=index;i<cases.length;i+=workers){
    const {spec,stage,seed}=cases[i];
    const save=buildSave(e,spec);
    const {state,winner,rounds}=e.simulateFullBattle(resolveStage(e,stage),save,seed,'tactical');
    const units=state.units.filter(u=>u.team==='player');
    assert.equal(units.length,6);
    assert.ok(winner&&rounds<=e.ROUND_LIMIT);
    runs.push({i,won:winner==='player',rounds,timeout:winner==='enemy'&&rounds>=e.ROUND_LIMIT&&units.some(u=>u.alive),
      hp:units.map(u=>u.hp),cards:state.totalCardsPlayed});
  }
  parentPort.postMessage(runs);
}
