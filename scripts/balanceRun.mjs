import {build} from 'esbuild';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {buildSave} from './v61_sim/helpers.mjs';
import {pathToFileURL} from 'node:url';
const label=process.argv[2]??'preview',dir='output/balance';
const teams=[
 'laojun donghuang nuwa tongtian hongjun luohou',
 'laojun xifang nuwa tongtian hongjun luohou',
 'laojun pangu nuwa tongtian hongjun luohou',
 'laojun tongtian yuanshi hongjun luohou nuwa',
 'laojun pangu hongjun tongtian sun_wukong luohou',
 'guanyin ao_bing tieshan kunpeng wen_zhong sun_wukong',
 'baize zhu_bajie jiang_ziya nezha yunxiao yang_jian',
 'pangu donghuang nuwa tongtian hongjun luohou',
 'laojun donghuang nuwa xifang hongjun tongtian',
 'kunpeng sun_wukong yuanshi tongtian hong_haier luohou',
 'laojun donghuang hongjun nezha yang_jian sun_wukong',
 'laojun pangu xifang yuanshi hou_yi hong_haier',
 'guanyin pangu jiang_ziya nezha yang_jian hong_haier',
 'laojun donghuang nuwa kunpeng wen_zhong leizhenzi',
 'laojun pangu hongjun nezha yang_jian sun_wukong',
 'laojun pangu hongjun yuanshi tongtian luohou'
].map(a=>a.split(' '));
const old={treasures:['zi_jin_gourd','annihilation_mill','jade_disc_fate','chaos_bell'],scrolls:['art_divine_focus','art_battle_drum','array_jiuqu','art_shift_formation']};
const kit={treasures:['qian_kun_ding','zi_jin_gourd','jade_disc_fate','chaos_bell'],scrolls:['array_liangyi','art_golden_elixir','art_shift_formation','art_divine_focus']};
if(isMainThread){
 mkdirSync(dir,{recursive:true});
 const file=dir+'/'+label+'.mjs';
 if(label==='before'&&!existsSync(file))throw Error('Missing archived pre-balance engine. Do not rebuild it from current sources.');
 if(label!=='before')await build({stdin:{contents:"export * from './scripts/v61_sim/engine_exports';export * from './src/engine/trials';export * from './src/engine/saveManager';export * from './src/engine/progression';export * from './src/data/recommendedLineups';",resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',outfile:file});
 const jobs=[],results=[];
 const count=+(process.argv[3]??24);
 for(let n=+(process.argv[4]??0);n<count;n++){
  const f=[1,61,121,201,281,351][n%6]+((Math.floor(n/6)*17+11)%[60,60,80,80,70,50][n%6]);
  const seed=310783+n*2087;
  for(let i=0;i<teams.length;i++)jobs.push({i,n,f,seed});
  for(const id of 'luohou tongtian yuanshi sun_wukong hong_haier kunpeng yang_jian nezha yunxiao wen_zhong hou_yi leizhenzi'.split(' '))jobs.push({id,n,f,seed});
 }
 if(!Number(process.argv[4]))for(let n=0;n<32;n++)for(let i=0;i<3;i++)jobs.push({i,n,f:280+n,seed:992117+n*197,stress:true});
 if(count>=180 && !Number(process.argv[4]))for(let n=0;n<12;n++)for(let i=0;i<32;i++)jobs.push({i,n,seed:191735+n*107,trial:true});
 await Promise.all(Array.from({length:8},()=>new Promise((ok,fail)=>{
  const w=new Worker(new URL(import.meta.url),{workerData:pathToFileURL(file).href});
  const send=()=>jobs.length?w.postMessage(jobs.splice(0,10)):w.terminate().then(ok);
  w.on('error',fail);w.on('message',r=>{results.push(...r);send()});send();
 })));
 writeFileSync(dir+'/'+label+'.json',JSON.stringify(results.sort((a,b)=>a.seed-b.seed||(a.i??99)-(b.i??99)||String(a.id).localeCompare(String(b.id)))));
 console.log(label,results.length);
}else{
 const e=await import(workerData);
 parentPort.on('message',batch=>parentPort.postMessage(batch.map(j=>{
  const {id,i,f,seed,n}=j;
  const formation=id?[...(Math.floor(n/6)%2?['guanyin','ao_bing','jiang_ziya']:['laojun','donghuang','nuwa']),id,'hongjun','fuxi']:teams[j.trial?4:i];
  const save=buildSave(e,{formation,...(i===3&&!j.trial?old:kit)});
  const stage=j.trial?e.trialStage(e.PLAYABLE_DEITY_IDS[i]):e.buildEndlessStage(f);
  const r=e.simulateFullBattle(stage,save,seed);
  const u=r.state.units.find(u=>u.team==='player'&&u.deityId===id);
  return {...j,w:+(r.winner==='player'),round:r.rounds,h:r.avgHpPct,enemy:r.state.units.filter(x=>x.team==='enemy').reduce((v,x)=>v+x.maxHp,0),...(u?{d:u.statsDealt,alive:+u.alive}:{} )};
 })));
}
