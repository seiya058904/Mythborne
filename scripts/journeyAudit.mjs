import {engine} from './quality.mjs';
import {mulberry32} from './v61_sim/helpers.mjs';
import {writeFileSync} from 'node:fs';
const e=await engine();
const final=process.argv.includes('--final');
const controls=[],runs=[];
for(const level of [1,4,5,6])for(const mode of ['good','bad','skip','empty','pure']){
 const s=e.createFreshSave(0);
 s.formation=mode==='bad'?['baize','yang_jian','yunxiao','zhu_bajie','nezha',null]:['nezha','zhu_bajie',null,'baize','yunxiao','yang_jian'];
 s.roster={};
 for(const id of s.formation.filter(Boolean))s.roster[id]={id,level,xp:0,stars:1,shards:50,realm:0,skillLv:1};
 s.deckScrolls=['art_spirit_breath','art_aegis_bell','array_bagua','guard_dinghai'];
 s.equippedTreasures=mode==='empty'?[null,null,null]:mode==='pure'?['fantian_yin','xuanyuan_sword','chaos_bell']:['fantian_yin','dinghai_pearls','merit_golden_lotus'];
 for(const id of s.equippedTreasures.filter(Boolean))s.treasures[id]={id,level:1,refine:1,shards:0};
 for(let k=1;k<=50;k++){
  const r=e.simulateFullBattle(e.CAMPAIGN_STAGES[5],s,101*k,mode==='skip'?'naive_no_cards':'tactical');
  controls.push({level,mode,k,w:+(r.winner==='player'),hp:r.avgHpPct});
 }
}
for(const packs of [true,false])for(let n=0;n<20;n++){
 const s=e.createFreshSave(0),rng=mulberry32((final?582011:301412)+n);
 let fights=0;
 for(const stage of e.CAMPAIGN_STAGES){
  if(packs)for(const key of Object.keys(s.freePacks))while(s.freePacks[key])if(!e.openBoosterPack(s,key,rng).ok)throw Error(key);
  if(packs)for(const key of Object.keys(s.freeTreasurePacks))while(s.freeTreasurePacks[key])if(!e.openTreasureVault(s,key,rng).ok)throw Error(key);
  if(!s.clearedStages.length||stage.id.endsWith('-1'))Object.assign(s,e.recommendLineups(s,stage,'best_owned')[0].playable);
  let won=false;
  for(let attempt=0;attempt<5&&!won;attempt++){
   const items=[...s.formation.filter(Boolean).map(id=>['deity',id]),...s.equippedTreasures.filter(Boolean).map(id=>['treasure',id])];
   while(items.map(([kind,id])=>e.advanceGrowth(s,kind,id,1)).some(Boolean)){}
   const seed=(final?305555:903721)+n*1000+fights++;
   const r=e.simulateFullBattle(stage,s,seed);
   won=r.winner==='player';
   runs.push({packs,n,id:stage.id,attempt,won,round:r.rounds,gold:s.gold,roster:Object.keys(s.roster).length,equipment:Object.keys(s.treasures).length,scrolls:s.unlockedScrolls.length,team:s.formation,gear:s.equippedTreasures,deck:s.deckScrolls,levels:items.map(([kind,id])=>(kind==='deity'?s.roster:s.treasures)[id].level)});
   if(won)e.claimBattleVictory(s,stage,String(seed));
  }
  if(!won)break;
 }
}
writeFileSync(final?'docs/final-journey.json':process.argv.includes('--balance')?'output/balance/growth.json':'docs/journeyCurrent.json',JSON.stringify({controls,runs}));
// Report legacy acceptance independently, never silently substitute a lower level.
for(const level of [4,1]){
 const group=mode=>controls.filter(x=>x.level===level&&x.k<=10&&x.mode===mode);
 const wins=mode=>group(mode).reduce((a,x)=>a+x.w,0);
 const hp=mode=>group(mode).reduce((a,x)=>a+x.hp,0)/10;
 const checks=[wins('good')>wins('skip')+4,hp('good')>hp('skip')+40,wins('good')>wins('empty')+5,wins('pure')>wins('empty')+5];
 console.log('level',level,checks);
 if(process.argv.includes('--strict')&&!checks.every(Boolean))process.exitCode=1;
}
console.log(runs.length,runs.filter(x=>x.id==='5-3'&&x.won).length);
