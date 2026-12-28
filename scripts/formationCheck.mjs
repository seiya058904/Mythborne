import {build} from 'esbuild';
import {buildSave} from './v61_sim/helpers.mjs';
import {Worker, isMainThread, parentPort,workerData} from 'node:worker_threads';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const dir='output/balance/';
if(isMainThread){
 const jobs=[],results=[];
 for(const [file,key] of [['quality','pos'],['qualityCross','repeat']]){
  for(const x of JSON.parse(readFileSync('docs/'+file+'.json','utf8'))){
   if(x.kind===key&&x.f===55)jobs.push({kind:'position',team:x.team,seed:x.seed,old:x.w,f:55});
  }
 }
 const b=await build({entryPoints:['scripts/v61_sim/engine_exports.ts'],bundle:true,write:false,format:'esm',platform:'node',plugins:[{
  name:'planner-control',setup(ctx){ctx.onLoad({filter:/autoPlanner\.ts$/},args=>{
   const s=readFileSync(args.path,'utf8'),old=s.replace('if (opening) cost *= .35;', 'if (opening) cost *= 1;');
   if(s===old)throw Error('missing planner switch');
   return {loader:'ts',contents:old};
  })}
 }]});
 writeFileSync(dir+'noBonus.mjs',b.outputFiles[0].contents);
 for(let n=0;n<120;n++){
  const f=[66,145,240,310][n%4]+Math.floor(n/4),seed=810213+n*811;
  for(const id of ['peak_breakthrough','peak_intercept'])jobs.push({kind:'preset',id,f,seed});
  for(const i of [5,6,10,12])for(const previous of [true,false])jobs.push({kind:'planner',i,previous,seed,f});
 }
 const teams=['guanyin ao_bing tieshan kunpeng wen_zhong sun_wukong','baize zhu_bajie jiang_ziya nezha yunxiao yang_jian','laojun donghuang hongjun nezha yang_jian sun_wukong','guanyin pangu jiang_ziya nezha yang_jian hong_haier'];
 await Promise.all(Array.from({length:6},()=>new Promise((ok,fail)=>{
 const w=new Worker(new URL(import.meta.url),{workerData:teams});
 const send=()=>jobs.length?w.postMessage(jobs.splice(0,12)):w.terminate().then(ok);
 w.on('error',fail);w.on('message',r=>{results.push(...r);send()});send();
 })));
 writeFileSync(dir+'independent.json',JSON.stringify(results));console.log(results.length);
}else{
 const e=await import(pathToFileURL(dir+'launch.mjs').href);
 const old=await import(pathToFileURL(dir+'noBonus.mjs').href);
 parentPort.on('message',batch=>parentPort.postMessage(batch.map(j=>{
  const stage=e.buildEndlessStage(j.f);
  const save=buildSave(e,{formation:j.team??workerData[[5,6,10,12].indexOf(j.i)]?.split(' ')??[],heroLevel:j.team?36:50,awakenedMode:j.team?'none':'all',treasureLevel:j.team?18:20,treasures:['qian_kun_ding','zi_jin_gourd','jade_disc_fate','chaos_bell'],scrolls:['array_liangyi','art_golden_elixir','art_shift_formation','art_divine_focus']});
  if(j.id){
   const rec=e.recommendLineups(save,stage,'meta_top').find(r=>r.id==='meta_'+j.id);
   if(!rec||rec.substitutions.length)throw Error(j.id);
   Object.assign(save,rec.playable);
  }
  const r=(j.previous?old:e).simulateFullBattle(stage,save,j.seed);
  return {...j,w:+(r.winner==='player'),round:r.rounds,h:r.avgHpPct};
 })));
}
