import {build} from 'esbuild';
import {writeFileSync,readFileSync} from 'node:fs';
import {buildSave} from './v61_sim/helpers.mjs';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
mkdirSync('output/balance',{recursive:true});
const b=await build({stdin:{contents:`
export * from './scripts/v61_sim/engine_exports';
export * from './src/engine/saveManager';
export * from './src/engine/trials';
export {deityPower as officialPower} from './src/engine/power';

`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false});
const e=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].contents).toString('base64'));
const official=JSON.parse(readFileSync('docs/roleRoster.json','utf8'));
const revised={hongjun:110263,sun_wukong:76993,wen_zhong:65025,ao_bing:63003,jiang_ziya:66991,fuxi:71967,baize:63998,nezha:62485};
for(const id of e.PLAYABLE_DEITY_IDS){
 const s=e.createFreshSave(0);
 const {level,cost}=e.trialStatus(s,id);
 s.roster[id]={id,level,realm:0,skillLv:1,stars:1,awakened:false};
 e.applyGrowthRank(s.roster[id]);
 s.daoSource=cost;
 assert.equal(e.ascend(s,id,()=>true),true);
 assert.equal(s.daoSource,0);
 assert.equal(e.ascend(s,id,()=>true),false);
 const power=e.officialPower({id,level:50,skillLv:5,stars:5,realm:4,awakened:true}).total;
 assert.equal(power,revised[id]??official[id][4],id);
}
console.log('Verified official power and ascension for', e.PLAYABLE_DEITY_IDS.length, 'heroes');
if (!process.argv.includes('--fixture')) {
  const baseline=await import('../output/balance/before.mjs');
  const kit={formation:['laojun','donghuang','nuwa','tongtian','hongjun','luohou'],treasures:[],scrolls:[]};
  const hp=[];
  for(const api of [baseline,e]){
   const s=buildSave(api,kit);
   const list=[];
   for(let f=280;f<=311;f++){
    const {state}=api.createBattleState(api.buildEndlessStage(f),s,19);
    const enemies=state.units.filter(u=>u.team==='enemy');
    list.push(enemies.reduce((sum,u)=>sum+u.maxHp,0));
    const old=baseline.buildEndlessStage(f);
    assert.deepEqual(api.buildEndlessStage(f).enemies.map(u=>u.atkMult),old.enemies.map(u=>u.atkMult));
   }
   hp.push(Math.round(list.reduce((v,x)=>v+x,0)/list.length));
  }
  assert.deepEqual(e.CAMPAIGN_STAGES.map(s=>s.rewards),baseline.CAMPAIGN_STAGES.map(s=>s.rewards));
  console.log('power and ascensions',e.PLAYABLE_DEITY_IDS.length,'opening HP',hp);
  writeFileSync('output/balance/opening.json',JSON.stringify(hp));

}

// Only for an empty browser context. No player profile is read.
const demo=e.createFreshSave(0);
const all=buildSave(e,{formation:demo.formation,treasures:demo.equippedTreasures,scrolls:demo.deckScrolls});
Object.assign(demo,{roster:all.roster,treasures:all.treasures,unlockedScrolls:e.ALL_SCROLL_IDS,
  clearedStages:e.CAMPAIGN_STAGES.map(t=>t.id),endlessFloor:71});
writeFileSync('output/balance/rehearsal.json',JSON.stringify(demo));
