// Paired replacement benchmark. Run from root, e.g. node scripts/v7_sim/rank.mjs base 6c2a802 2
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build, version } from 'esbuild';
import { REPO_ROOT as root, buildSave, mulberry32 } from '../v61_sim/helpers.mjs';
import { SimWorkerPool } from '../v61_sim/pool.mjs';
import { kit,roles } from './rankSets.mjs';

const [tag,ref='6c2a802',count='2',mode='main']=process.argv.slice(2);
if(!/^[\w-]+$/.test(tag??'')||!/^([a-f\d]{7,40}|workspace)$/.test(ref)||!/^[1-6]$/.test(count)||!['main','pairs','gear','audit','seat'].includes(mode))
  throw Error('node scripts/v7_sim/rank.mjs TAG 6c2a802|workspace 1..6 main|pairs|gear|audit|seat');
const git=(...args)=>execFileSync('git',args,{cwd:root});
const revision=ref==='workspace'?ref:git('rev-parse',ref).toString().trim();
const dir=resolve(root,'output/v7/rank-pass',tag);
mkdirSync(resolve(dir,'..'),{recursive:true});
mkdirSync(dir);
const save=(file,data)=>writeFileSync(resolve(dir,file),JSON.stringify(data,null,2),{flag:'wx'});
const hash=data=>createHash('sha256').update(data).digest('hex');
const files={};
const bundle=(await build({
  entryPoints:[resolve(root,'scripts/v61_sim/engine_exports.ts')], bundle:true, format:'esm', platform:'node', target:'node24',write:false,
  plugins:[{name:'pinned',setup(b){b.onLoad({filter:/\.ts$/},({path})=>{
    const k=relative(root,path).replaceAll('\\','/');
    const contents=revision==='workspace'?readFileSync(path):git('show',revision+':'+k);
    files[k]=hash(contents);
    return {contents,loader:'ts'};
  })}}],
})).outputFiles[0].contents;
const path=resolve(dir,'engine.mjs');
writeFileSync(path,bundle,{flag:'wx'});
save('snapshot.json',{revision,files,bundle:hash(bundle),esbuild:version,node:process.version});
const e=await import(pathToFileURL(path));
const specs=[];
const split=x=>x.split(' ');
function add(context,formation,treasures,scrolls,id,extra={}) {
  for(const [names,table] of [[formation,e.DEITIES],[treasures,e.TREASURES],[scrolls,e.SECRET_SCROLLS]]){
    if(names.some(x=>!table[x])||new Set(names).size!==names.length) throw Error(context+' '+names);
  }
  specs.push({context,formation,treasures,scrolls,id,role:e.DEITIES[id].role,...extra});
}
if(mode==='main') for(const [label,line,alt,items,cards] of kit) for(const id of e.PLAYABLE_DEITY_IDS){
  const a=split(line), role=e.DEITIES[id].role;
  if(e.DEITIES[a[2]].role===role)a[2]=alt;
  a[roles.indexOf(role)]=id;
  add(label,a,split(items),split(cards),id);
}
const pairs=[
 ['风火','ao_bing zhao_gongming nezha * + laojun','hong_haier tongtian','tieshan yunxiao',2],
 ['水雷','* zhao_gongming xingtian hou_yi + fuxi','ao_bing zhu_bajie','yuanshi wen_zhong',2],
 ['心契','+ zhu_bajie sha_wujing * baize tang_sanzang','nuwa guanyin','sun_wukong yang_jian',1],
 ['开天','* ao_bing xingtian hou_yi yang_jian baize','pangu sha_wujing','kaiti_axe fantian_yin',0],
 ['周转','ao_bing nezha zhao_gongming * + baize','laojun fuxi','tongtian yuanshi',3],
 ['戒印','zhu_bajie sun_wukong sha_wujing hong_haier * +','tang_sanzang jiang_ziya','guanyin baize',1],
];
if(mode==='pairs')for(const [context,line,test,mate,k] of pairs)for(const id of split(test))for(const partner of split(mate)){
  const treasures=split(kit[k][3]);
  if(e.TREASURES[partner])treasures[0]=partner;
  add(context,split(line.replace('*',id).replace('+',partner)),treasures,split(kit[k][4]),id,{partner});
}
// One fixed slot with an empty-slot control. In audit, rotate the other
// three slots to measure full builds rather than just the isolated effect.
const audit=mode==='audit';
if(mode==='gear'||audit)for(const [label,line,,items,cards] of kit){
  for(const category of ['treasure','scroll']){
    const table=category==='treasure'?e.TREASURES:e.SECRET_SCROLLS;
    const rest=audit?split(category==='treasure'?items:cards).slice(1):[];
    for(const choice of ['',...Object.keys(table)]){
      if(rest.includes(choice))continue;
      const picks=choice?[...rest,choice]:rest;
      add(label,split(line),category==='treasure'?picks:split(items),category==='scroll'?picks:split(cards),split(line)[0],
        {category,choice:choice||'empty',tier:table[choice]?.tier,name:table[choice]?.name??'空位'});
    }
  }
}
if(mode==='seat')for(const [label,line,,items,cards] of kit){
  const team=split(line);
  for(const [a,b] of [[0,0],[0,3],[1,4],[2,5],[0,1],[3,4]]){
    const seats=[...team];
    [seats[a],seats[b]]=[seats[b],seats[a]];
    add(label,seats,split(items),split(cards),team[0],{a,b});
  }
}
const floors=[35,42,48,53,57,63,69,77,38,44,50,55,60,65,73,82];
const cases=mode==='main' ? [
  ['awakened',50,'all',floors],['initial',50,'none',floors],['story',25,'none',['3-3','4-3','5-3',4,8,12]],
] : mode!=='pairs' ? [['awakened',50,'all',audit?[40,45,52,54,56,58,62,64,66,70,74,78,80,86,89,92]:floors]] : [['awakened',50,'all',floors.concat([41,47,51,59,61,67,75,85])]];
for(const spec of specs){
  const save=buildSave(e,{...spec,heroLevel:50,treasureLevel:20,awakenedMode:'all'});
  spec.teamPower=e.formationPower(save).total;
  if(spec.category)spec.cardPower=spec.choice==='empty'?0:e.cardPower(save,spec.category,spec.choice).total;
}
const plan=[], batches=[];
for(let rep=0;rep<Number(count);rep++)for(const [band,heroLevel,awakenedMode,stages] of cases){
  const rng=mulberry32((audit?255979:762448)+rep*1303);
  for(let i=0;i<stages.length;i++){
    const seed=Math.floor(rng()*1e9);
    for(const [key,{formation,treasures,scrolls}] of specs.entries())plan.push({
      id:plan.length, policy:'exact', stageSpec:stages[i], seed,
      saveSpec:{formation,treasures,scrolls,heroLevel,treasureLevel:heroLevel*.4,awakenedMode},
      meta:{band,key,rep},
    });
    if((i+1)%8===0||i===stages.length-1)batches.push(plan.length);
  }
}
const sample=hash(JSON.stringify(plan));
save('cases.json',{mode,cases,specs,sample,count});
const roster=e.PLAYABLE_DEITY_IDS.map(id=>{
  const d=e.DEITIES[id];
  const power={};
  for(const [band,heroLevel,awakenedMode] of cases)power[band]=e.deityPower(buildSave(e,{...specs[0],heroLevel,awakenedMode}).roster[id]).total;
  return {id,name:d.name,role:d.role,initial:e.deityAspect(id,false).tier,awakened:e.deityAspect(id,true).tier,power};
});
save('roster.json',roster);
const pool=new SimWorkerPool(path,3);
const started=performance.now(), rows=[];
console.log(revision,hash(bundle),plan.length,sample,mode);
try{
  for(const end of batches){
    const batch=await pool.evalBatch(plan.slice(rows.length,end),12);
    const out=[];
    for(const row of batch){
      if(row.id!==rows.length||row.rounds>e.ROUND_LIMIT)throw Error('Bad row '+row.id);
      const {band,key,rep}=row.meta,{stageSpec,seed}=plan[row.id],spec=specs[key];
      const heroes=Object.values(row.units);
      const item={band,key,rep,stage:stageSpec,seed,win:row.won,timeout:row.timeout,rounds:row.rounds,alive:row.aliveCount,
        hero:row.units[spec.id],damage:heroes.reduce((s,h)=>s+h.dealt,0),link:row.endHeartlinkTarget};
      rows.push(item);out.push(item);
    }
    writeFileSync(resolve(dir,'batch-'+end+'.json'),JSON.stringify(out),{flag:'wx'});
    console.log(end,Math.round((performance.now()-started)/1000)+'s',out[0].band);
  }
}finally{await pool.close();}
save('done.json',{rows:rows.length,sample,seconds:(performance.now()-started)/1000});
