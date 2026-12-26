// node scripts/v7_sim/bonds.mjs TAG [repeats] [standard|hard]
// Equal-sized opening bonuses isolate the cost of rewarding faction counts
// on top of named bonds. There are no faction effects in the shipped game.
import assert from 'node:assert/strict';
import {REPO_ROOT as root} from '../v61_sim/helpers.mjs';
import {snapshot} from './bondSnapshot.mjs';

const [tag,repeats='8',difficulty='standard']=process.argv.slice(2);
if(!['standard','hard'].includes(difficulty))throw Error('Expected standard|hard');
if(!/^[1-9]\d?$/.test(repeats))throw Error('Expected repeat count 1..99');
const modifier={
  name:'bond-study',
  setup(ctx) {
    // Only the test bundle delegates its bond module through this adapter.
    // The production engine and tactical planner stay byte-for-byte unedited.
    ctx.onResolve({filter:/^(bond-study|\.\/bonds|\.\.\/engine\/bonds)$/},()=>({path:'test-bonds',namespace:'study'}));
    ctx.onLoad({filter:/.*/,namespace:'study'},()=>({resolveDir:root,loader:'ts',contents:`
      export * from './src/engine/bonds.ts';
      import * as live from './src/engine/bonds.ts';
      let variant='bonds', light={};
      export function selectVariant(mode, factions) {
        variant=mode;
        light=factions;
      }
      export function computeSynergies(ids) {
        return variant==='none'?[]:live.computeSynergies(ids);
      }
      export function bondStats(active,id,base) {
        const st=live.bondStats(active,id,base);
        if(variant!=='light')return st;
        return {...st,
          hp:Math.round(st.hp*(light.primordial?1.03:1)),
          crit:st.crit+(light.chan ? .03 : 0),
          atk:Math.round(st.atk*(light.jie?1.03:1)),
          def:Math.round(st.def*(light.west?1.03:1))};
      }`}));
  }
};
const {engine,saveResult}=await snapshot('comparison',tag,[modifier]);
const {simulateFullBattle,formationPower,buildEndlessStage,DEITIES,createFreshSave,selectVariant}=engine;
const teams={
  sanqing:['yuanshi','niu_mowang','laojun','tongtian','wen_zhong','baize'],
  creation:['pangu','niu_mowang','yuanshi','tongtian','nuwa','wen_zhong'],
  rivals:['sun_wukong','niu_mowang','yuanshi','yang_jian','laojun','wen_zhong'],
  flame:['niu_mowang','nezha','yuanshi','hong_haier','tieshan','laojun'],
  pilgrimage:['zhu_bajie','sun_wukong','sha_wujing','tang_sanzang','tongtian','yuanshi'],
  control:['yuanshi','laojun','wen_zhong','fuxi','zhao_gongming','baize'],
};
const gear=['annihilation_mill','dinghai_pearls','jade_disc_fate','chaos_bell'];
const scrolls=['guard_jinguang','art_battle_drum','array_wuxing','art_divine_focus'];
const floors=difficulty==='hard'?[119,125,126,131,138,142,154,161]:[32,49,65,81,97,108,119,130];
const seeds=Array.from({length:Number(repeats)},(_,i)=>72001+i*137);
const modes=['none','bonds','light'];
const report={start:new Date().toISOString(),difficulty,teams,gear,scrolls,floors,seeds,modes,
  policy:'tactical',level:'L50 5* realm4 skill5 awakened, relics L20 refine5',
  light:'2+ in faction grants the entire team a single base bonus: primordial HP +3%, chan crit +3pp, jie ATK +3%, west DEF +3%. No upper tier.',
  raw:[],summary:{}};
const time0=performance.now();
const mean=(arr,fn)=>+(arr.reduce((v,r)=>v+fn(r),0)/arr.length).toFixed(3);
for (const [name,formation] of Object.entries(teams)) {
  const s=createFreshSave(0);
  s.formation=formation;
  s.equippedTreasures=gear;
  s.deckScrolls=scrolls;
  for(const id of formation)s.roster[id]={id,level:50,realm:4,stars:5,skillLv:5,awakened:true};
  for(const id of gear)s.treasures[id]={id,level:20,refine:5};
  const lightFactions=Object.fromEntries(['primordial','chan','jie','west'].map(f=>[f,formation.filter(id=>DEITIES[id].faction===f).length>=2]));
  selectVariant('bonds',lightFactions);
  const p=formationPower(s);
  const stats=report.summary[name]={lightFactions,power:p.total,characterBonds:p.characterBonds};
  for(const floor of floors) for(const seed of seeds) for(const mode of modes) {
    selectVariant(mode,lightFactions);
    const {state,winner,rounds,avgHpPct}=simulateFullBattle(buildEndlessStage(floor),s,seed,'tactical');
    const team=state.units.filter(u=>u.team==='player');
    const foes=state.units.filter(u=>u.team==='enemy');
    const hpLeft=mean(foes,u=>u.alive?u.hp/u.maxHp*100:0);
    const bonds=state.playerSynergies.map(b=>b.id);
    if(bonds.length!==Number(mode!=='none'&&name!=='control') || bonds.some(id=>id!==name))throw Error(JSON.stringify({name,bonds}));
    report.raw.push({name,floor,seed,mode,win:winner==='player',rounds,avgHpPct,hpLeft,score:+(avgHpPct-hpLeft).toFixed(2),
      nuwaShields:team.find(u=>u.deityId==='nuwa')?.statsShielded,pattern:state.resonance.pattern});
  }
  for(const mode of modes) {
    const rows=report.raw.filter(v=>v.mode===mode&&v.name===name);
    stats[mode]={n:rows.length,wins:rows.filter(x=>x.win).length,rounds:mean(rows,x=>x.rounds),hp:mean(rows,x=>x.avgHpPct),enemyHp:mean(rows,x=>x.hpLeft),margin:mean(rows,x=>x.score),nuwaShields:mean(rows,x=>x.nuwaShields??0)};
  }
  console.log(name,JSON.stringify(stats),Math.round((performance.now()-time0)/100)/10+'s');
}
const records=(team,mode)=>report.raw.filter(r=>r.name===team&&r.mode===mode).map(({mode,...row})=>row);
assert.deepEqual(records('control','none'),records('control','bonds'));
report.totals=Object.fromEntries(modes.map(mode=>{
  const rows=report.raw.filter(r=>r.mode===mode);
  return [mode,{n:rows.length,wins:rows.filter(r=>r.win).length,rounds:mean(rows,r=>r.rounds),hp:mean(rows,r=>r.avgHpPct)}];
}));
console.log(report.totals);
saveResult('results',report);
