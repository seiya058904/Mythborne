import {build} from 'esbuild';
import {buildSave} from './v61_sim/helpers.mjs';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {pathToFileURL} from 'node:url';
import {writeFileSync,mkdirSync,existsSync} from 'node:fs';
const dir='output/tank/';
const label=process.argv[2]??'test';
const gear={treasures:['qian_kun_ding','zi_jin_gourd','jade_disc_fate','chaos_bell'],scrolls:['array_liangyi','art_golden_elixir','art_shift_formation','art_divine_focus']};
const cores=[
 'laojun nuwa tongtian hongjun luohou',
 'guanyin jiang_ziya yang_jian hong_haier nezha',
 'baize tieshan wen_zhong sun_wukong kunpeng',
 'laojun hongjun yuanshi tongtian luohou',
 'guanyin baize yunxiao fuxi hou_yi',
 'nuwa laojun sun_wukong xifang yang_jian',
];
if(isMainThread){
 mkdirSync(dir,{recursive:true});
 const file=dir+label+'.mjs';
 if(label==='before'&&!existsSync(file))throw Error('Pre-adjustment snapshot missing');
 if(label!=='before')await build({stdin:{contents:"export * from './scripts/v61_sim/engine_exports';export {formationPower as livePower} from './src/engine/power';export {recommendLineups} from './src/data/recommendedLineups'",resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',outfile:file});
 const e=await import(pathToFileURL(file).href);
 const jobs=[],out=[],pairs=[];
 const tanks=e.PLAYABLE_DEITY_IDS.filter(id=>e.DEITIES[id].role==='tank');
 const extra=process.argv.includes('--extra');
 const count=Number(process.argv[3]||36);
 const offset=Number(process.argv[4]||0);
 const samples=extra?[
  'laojun nuwa tongtian hongjun luohou',
  'guanyin baize yunxiao fuxi hou_yi',
  'nuwa laojun sun_wukong xifang yang_jian',
  'laojun nuwa xifang hongjun tongtian',
  'pangu nuwa tongtian hongjun luohou',
  'donghuang jiang_ziya nezha baize yang_jian',
  'guanyin shen_gongbao nezha hong_haier yang_jian',
 ]:cores;
 for(const tank of tanks)for(const [k,txt] of samples.entries()){
  if(process.argv.includes('--bell') && tank!=='donghuang')continue;
  const five=txt.split(' ');
  if(five.includes(tank))continue;
  const power=id=>{
   const formation=[five[0],id,...five.slice(1)];
   if(extra && k<=3 && id!==tank) [formation[1],formation[4]]=[formation[4],formation[1]];
   return {id,formation,p:e.livePower(buildSave(e,{...gear,formation})).total};
  };
  const a=power(tank);
  const b=e.PLAYABLE_DEITY_IDS.filter(id=>e.DEITIES[id].role===(extra&&k<=3?'damage':'support')&&!five.includes(id)).map(power)
   .sort((l,r)=>Math.abs(l.p-a.p)-Math.abs(r.p-a.p))[0];
  if(Math.abs(b.p/a.p-1)>.02)continue;
  pairs.push({tank,k,alt:b.id,p:a.p,q:b.p,a:a.formation,b:b.formation});
  for(let n=offset;n<offset+count;n++){
   const f=[64,125,196,270,333,376][n%6]+(Math.floor(n/6)*13+k*7)%40;
   const seed=953651+803*n+19*k;
   for(const [arm,x] of [a,b].entries())jobs.push({tank,k,arm,n,f,seed,formation:x.formation});
  }
 }
 if(!process.argv.includes('--bell'))for(let n=offset;n<offset+count;n++)for(const id of ['peak_trinity','peak_breakthrough','peak_intercept','peak_center','peak_monkey','peak_sustain']){
  jobs.push({id,n,f:[64,125,196,270,333,376][n%6]+(Math.floor(n/6)*13)%40,seed:953651+803*n});
 }
 console.log('matched',pairs.length);
 await Promise.all(Array.from({length:7},()=>new Promise((ok,fail)=>{
  const w=new Worker(new URL(import.meta.url),{workerData:pathToFileURL(file).href});
  const send=()=>jobs.length?w.postMessage(jobs.splice(0,12)):w.terminate().then(ok);
  w.on('error',fail);w.on('message',r=>{out.push(...r);send()});send();
 })));
 writeFileSync(dir+label+'.json',JSON.stringify({pairs,out:out.sort((a,b)=>a.seed-b.seed||String(a.tank??a.id).localeCompare(String(b.tank??b.id))||a.arm-b.arm)}));
 console.log(out.length);
}else{
 const e=await import(workerData);
 parentPort.on('message',batch=>parentPort.postMessage(batch.map(j=>{
  const stage=e.buildEndlessStage(j.f);
  const save=buildSave(e,{...gear,formation:j.formation??[]});
  if(j.id)Object.assign(save,e.recommendLineups(save,stage,'meta_top').find(r=>r.id==='meta_'+j.id).playable);
  const r=e.simulateFullBattle(stage,save,j.seed);
  const us=r.state.units.filter(u=>u.team==='player'),u=us.find(x=>x.slot===1);
  const {formation,...meta}=j;
  return {...meta,w:+(r.winner==='player'),round:r.rounds,h:r.avgHpPct,alive:us.filter(x=>x.alive).length,shield:u?.statsShielded,damage:u?.statsDealt};
 })));
}
