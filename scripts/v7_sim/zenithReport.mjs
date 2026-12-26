// From root: node scripts/v7_sim/zenithReport.mjs D [report]
// Separate fourth-slot run: node scripts/v7_sim/zenithReport.mjs D fullGear loadout
// 32 heroes: node scripts/v7_sim/zenithReport.mjs TAG report celestial [gearTag]
import { existsSync,readFileSync,readdirSync,writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO_ROOT as root } from '../v61_sim/helpers.mjs';

const [suffix='D',name='report',extra,gearTag=suffix]=process.argv.slice(2);
if([suffix,name,gearTag].some(x=>!/^[\w-]+$/.test(x)))throw Error('Invalid tag');
const celestial=extra==='celestial';
const dir=resolve(root,celestial?'output/v7/celestial':'output/v7/zenith');
const read=(tag,key)=>JSON.parse(readFileSync(resolve(dir,tag,key+'.json'),'utf8'));
const primary=(extra==='loadout'?'loadout':'main')+suffix;
const e=await import(pathToFileURL(resolve(dir,primary,'engine.mjs')));
const input=read(primary,'snapshot').files;
const manifest={};
const matches=new Map();
function dataset(mode,revision=suffix){
  const tag=mode+revision, {specs}=read(tag,'cases'),snapshot=read(tag,'snapshot');
  const drift=Object.entries(snapshot.files).filter(([k,h])=>input[k]!==h).map(([k])=>k);
  // Trial requirements and summon weights are bypassed by buildSave.
  // Neither they nor the preview ratings enter the tactical combat loop.
  const outsideBattle=['src/engine/skillValue.ts','src/engine/power.ts','src/engine/trials.ts','src/data/packs.ts'];
  if(drift.some(k=>!outsideBattle.includes(k)))throw Error('Engine mismatch: '+tag+' '+drift);
  const done=read(tag,'done');
  const rows=readdirSync(resolve(dir,tag)).filter(k=>k.startsWith('batch-')).flatMap(k=>read(tag,k.slice(0,-5)))
    .map(r=>({...r,mateStats:r.mate,...specs[r.key]}));
  if(rows.length!==done.rows)throw Error('Incomplete: '+tag);
  const before=matches.size;
  for(const r of rows){
    // The same real formation can serve several comparisons, e.g. as both
    // a tank baseline and a support baseline. Count it once in uniqueBattles.
    const key=JSON.stringify([r.formation,r.treasures,r.scrolls,r.heroLevel,r.awakenedMode,r.stage,r.seed]);
    const result=JSON.stringify([r.win,r.rounds,r.alive,r.avgHpPct,r.hero.dealt+r.allies.dealt]);
    if(matches.has(key)&&matches.get(key)!==result)throw Error('Inconsistent replay: '+key);
    matches.set(key,result);
  }
  manifest[tag]={...done,newMatches:matches.size-before,sample:snapshot.sample,bundle:snapshot.bundle,nonCombatDrift:drift};
  return rows;
}
const total=(rows,f)=>rows.reduce((n,r)=>n+f(r),0);
const avg=(rows,f)=>rows.length?+(total(rows,f)/rows.length).toFixed(3):null;
function metrics(rows){
  const m=f=>avg(rows,f);
  return {n:rows.length,wins:total(rows,x=>x.win),winPct:m(x=>100*x.win),timeouts:total(rows,x=>x.timeout),
    rounds:m(x=>x.rounds),survivors:m(x=>x.alive),hpPct:m(x=>x.avgHpPct),survivalPct:m(x=>100*x.hero.alive),
    dealt:m(x=>x.hero.dealt),healed:m(x=>x.hero.healed),shield:m(x=>x.hero.shielded),assist:m(x=>x.hero.assist),
    teamExceptHero:{dealt:m(x=>x.allies.dealt),maxHp:m(x=>x.allies.hp),healed:m(x=>x.allies.healed),survivors:m(x=>x.allies.alive)},
    dao:m(x=>x.dao??0)||undefined,souls:m(x=>x.souls??0)||undefined,
    rebirthPct:rows.some(r=>r.revived!==undefined)?m(x=>100*x.revived):undefined,
    mate:rows.some(r=>r.mate)?{dealt:m(x=>x.mateStats.dealt),healed:m(x=>x.mateStats.healed)}:undefined};
}
const by=(rows,fn,report=metrics)=>Object.fromEntries(Object.entries(Object.groupBy(rows,fn)).map(([k,list])=>[k,report(list)]));
const heroes=rows=>by(rows,x=>x.id);
function paired(rows,a,b,key='id'){
  const group=x=>[x.band,x.context,x.stage,x.seed].join('/');
  const control=new Map(rows.filter(x=>x[key]===b).map(x=>[group(x),x]));
  const pairs=rows.filter(x=>x[key]===a).map(x=>[x,control.get(group(x))]);
  if(!pairs.length||pairs.length!==control.size||pairs.some(x=>!x[1]))throw Error('Unmatched control '+a+' '+b);
  return {a,b,n:pairs.length,onlyA:pairs.filter(([x,t])=>x.win>t.win).length,onlyB:pairs.filter(([x,t])=>x.win<t.win).length,
    deltaRounds:avg(pairs,([x,t])=>x.rounds-t.rounds),deltaAlliesDealt:avg(pairs,([x,t])=>x.allies.dealt-t.allies.dealt),
    deltaHeroDealt:avg(pairs,([x,t])=>x.hero.dealt-t.hero.dealt),deltaSurvivors:avg(pairs,([x,t])=>x.alive-t.alive)};
}
function items(data){
  return by(data,x=>x.id,rows=>by(rows,x=>x.type,list=>{
    const choices=[...new Set(list.map(x=>x.choice))],base=metrics(list.filter(x=>!x.choice));
    const table=list[0].type==='treasures'?e.TREASURES:e.SECRET_SCROLLS;
    if(!choices.includes('')||Object.keys(table).some(id=>!choices.includes(id)))throw Error('Incomplete gear');
    return {base,changes:choices.filter(Boolean).map(id=>{
      const contexts=new Set(list.filter(x=>x.choice===id).map(x=>x.context));
      return {name:table[id].name,...paired(list.filter(x=>contexts.has(x.context)),id,'','choice')};
    })};
  }));
}
if(extra==='loadout'){
  const rows=dataset('loadout');
  const report={manifest,totalBattles:rows.length,fourthSlot:items(rows)};
  writeFileSync(resolve(dir,name+'.json'),JSON.stringify(report,null,2),{flag:'wx'});
  console.log(name,report.totalBattles);
  process.exit(0);
}
const main=dataset('main'),probe=dataset('probe'),trace=dataset('trace'),gear=dataset(celestial?'loadout':'gear',gearTag),limit=dataset('limit');
const impact=celestial?by(dataset('impact',gearTag),x=>x.id,rows=>({
  n:rows.length,pressure:total(rows,x=>x.pressure),absorbed:total(rows,x=>x.absorbed),unbroken:total(rows,x=>x.unbroken),
  unbrokenShare:total(rows,x=>x.unbroken)/total(rows,x=>x.pressure),
})):undefined;
const trained=main.filter(x=>x.band==='awakened');
const roles=by(trained,x=>x.role,heroes);
const sameSlot=by(trace,x=>x.id,rows=>{
  const opening=rows.flatMap(x=>x.casts.slice(0,4)),casts=rows.flatMap(x=>x.casts);
  const action=a=>({n:a.length,dao:avg(a,x=>x.dao),souls:avg(a,x=>x.souls),afterRebirth:avg(a,x=>Number(x.revived)),
    markBlasts:avg(a,x=>x.swords),directHp:avg(a,x=>x.direct),heal:avg(a,x=>x.heal)});
  return {...metrics(rows),opening:action(opening),allCasts:action(casts),
    dodges:total(rows,r=>r.dodges??0),targeted:total(rows,r=>r.targeted??0),counters:total(rows,r=>r.counters??0),
    counterHp:avg(rows,r=>r.counterHp??0),
    actedAfterRebirth:rows.filter(r=>r.revived&&r.casts.some(c=>c.revived)).length};
});
const extremes=by(limit.filter(x=>x.mate),x=>x.context,rows=>by(rows,x=>[x.id,x.mate].join('/'),list=>({
  bonds:list[0].bonds,...metrics(list),highestWin:Math.max(0,...list.filter(x=>x.win).map(x=>x.stage))})));
const equipment=items(gear);
const heroCount=e.PLAYABLE_DEITY_IDS.length;
if(celestial&&Object.keys(equipment).length!==heroCount)throw Error('Missing hero loadout');
const expected=celestial?heroCount*read('loadout'+gearTag,'cases').cases[0][3].length*
  Number(read('loadout'+gearTag,'snapshot').times):0;
const allGear=Object.fromEntries(['treasures','scrolls'].map(type=>{
  const grouped=Object.groupBy(Object.values(equipment).flatMap(data=>data[type].changes),row=>row.a);
  const totals=Object.entries(grouped).map(([id,rows])=>{
    const n=total(rows,x=>x.n),onlyA=total(rows,x=>x.onlyA),onlyB=total(rows,x=>x.onlyB);
    if(celestial&&(rows.length!==heroCount||n!==expected))
      throw Error('Missing fourth-slot cases: '+id);
    return {id,name:rows[0].name,heroes:rows.length,n,onlyA,onlyB,netWins:onlyA-onlyB};
  });
  return [type,totals.sort((a,b)=>b.netWins-a.netWins)];
}));
let mixed;
if(celestial&&existsSync(resolve(dir,'mixed'+suffix,'comparison.json'))){
  const data=dataset('mixed');
  const comparison=read('mixed'+suffix,'comparison');
  if(comparison.done.rows!==data.length||comparison.sample!==manifest['mixed'+suffix].sample)throw Error('Mixed report mismatch');
  mixed={source:'mixed'+suffix+'/comparison.json',open:comparison.open.overall,elite:comparison.elite.overall};
}
const report={
  manifest,totalBattles:total(Object.values(manifest),x=>x.rows),uniqueBattles:matches.size,mixed,
  notes:['同位对照固定五名队友和装备，主榜只在相同职业内部比较。','极限组变动包括上场成员，胜场变化不能全部归因于羁绊。','出手采样只计已结算的招式，直接扣血不含反击、反应、持续伤害与溢出。','助攻是所促成伤害，不能累加到全队伤害。罗睺治疗为记在本人名下的实际治疗。','装备逐个与空位比较，样本用于检查覆盖与方向，未做全组合穷举。'],
  power:read(primary,'roster').awakened,
  roles,main:by(main,x=>x.band,heroes),sameSlot,pressure:by(probe,x=>x.stage<60?'favorable':x.stage<=80?'contested':'adverse',heroes),
  byPosition:by(trace,x=>x.context,heroes),
  paired:{support:paired(trained,'hongjun','laojun'),warrior:paired(trained,'luohou','sun_wukong'),
    fixed:paired(trace,'luohou','tongtian'),fixedSupport:paired(trace,'hongjun','yuanshi')},
  solo:heroes(limit.filter(x=>!x.mate)),extremes,equipment,allGear,impact,
};
writeFileSync(resolve(dir,name+'.json'),JSON.stringify(report,null,2),{flag:'wx'});
console.log(name,report.totalBattles,JSON.stringify(report.paired));
