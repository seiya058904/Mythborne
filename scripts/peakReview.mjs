import {build} from 'esbuild';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {buildSave} from './v61_sim/helpers.mjs';
import * as old from '../output/tank/current.mjs';
const roster=JSON.parse(readFileSync('docs/roleRoster.json','utf8'));
async function engine(previous){
 const result=await build({stdin:{contents:"export * from './scripts/v61_sim/engine_exports';export {recommendLineups,suggestFormation} from './src/data/recommendedLineups'",resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',write:false,plugins:previous?[{name:'previous',setup(b){
 b.onLoad({filter:/peakPowerCalibration\.ts$/},()=>({contents:'export const PEAK_DEITY_POWER='+JSON.stringify(Object.fromEntries(Object.entries(roster).map(([k,v])=>[k,v[4]])))}))
 }}]:[]});
 return import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));
}
const live=await engine(false), control=await engine(true);
const gear={treasures:['qian_kun_ding','zi_jin_gourd','jade_disc_fate','chaos_bell'],scrolls:['array_liangyi','art_golden_elixir','art_shift_formation','art_divine_focus']};
const rows=[],picks=[];
for(let i=0;i<12;i++){
 const stage=live.buildEndlessStage(65+i*19);
 for(const e of [control,live]){
  const s=buildSave(e,{...gear,formation:[]});
  if(i%3)Object.keys(s.roster).forEach((k,j)=>{if((j*7+i)%5< i%3)delete s.roster[k]});
  const a=e.suggestFormation(s,stage);
  const preset=e.recommendLineups(s,stage,'meta_top').map(r=>r.playable.formation);
  for(const f of [a,...preset])assert.ok(f.length===6&&new Set(f).size===6&&f.every(k=>s.roster[k]));
  picks.push({a,preset});
 }
}
for(const id of ['yuanshi','laojun','donghuang'])for(let n=0;n<72;n++){
 const formation=n%2?['guanyin','pangu','fuxi','tongtian','hong_haier','wen_zhong']:['xifang','ao_bing','jiang_ziya','sun_wukong','nezha','yunxiao'];
 formation[id==='yuanshi'?4:id==='laojun'?0:1]=id;
 const floor=[65,100,145,190,230,285][n%6]+Math.floor(n/6)*3;
 const run=e=>e.simulateFullBattle(e.buildEndlessStage(floor),buildSave(e,{...gear,formation}),754221+n*309);
 const after=run(live);
 assert.deepEqual(after,run(control));
 for(const [version,r] of [run(old),after].entries()){
 const u=r.state.units.find(x=>x.team==='player'&&x.deityId===id);
 rows.push({version,id,n,w:+(r.winner==='player'),hp:r.avgHpPct,d:u.statsDealt,t:r.rounds,shield:u.statsShielded});
 }
}
writeFileSync('output/tank/peakReview.json',JSON.stringify({picks,rows}));
