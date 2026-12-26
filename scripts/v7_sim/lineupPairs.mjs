// Freeze before editing the recommender: node scripts/v7_sim/lineupPairs.mjs baseline
// Evaluate: node scripts/v7_sim/lineupPairs.mjs runTag baseline [train|holdout] [seedCount]
// Replay the exact missing decks from recommend.mjs: node scripts/v7_sim/lineupPairs.mjs runTag recommendTag replay
// Unseen missing-card templates: node scripts/v7_sim/lineupPairs.mjs runTag baseline sealed [seedCount]
// Both loadouts are replayed by ONE engine. Do not fit to the held-out results.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {REPO_ROOT} from '../v61_sim/helpers.mjs';
import {snapshot} from './bondSnapshot.mjs';
const [tag,reference,split='train',repeats='4']=process.argv.slice(2);
const holdout=split==='holdout';
const replay=split==='replay';
const sealed=split==='sealed';
assert.ok(holdout||replay||sealed||split==='train');
assert.match(repeats,/^[1-9]\d?$/);
const {engine,saveResult}=await snapshot('lineups',tag);
const {createFreshSave,simulateFullBattle,buildEndlessStage,deityPower,recommendLineups,hasCard,
  PLAYABLE_DEITY_IDS,ALL_TREASURE_IDS,ALL_SCROLL_IDS,DEITIES,createBattleState,applyLineup}=engine;
function fresh({missing,gearLoss,scrollLoss,training}) {
  const save=createFreshSave(0);
  save.roster={};
  save.treasures={};
  PLAYABLE_DEITY_IDS.forEach((id,i)=>{
    if(missing.includes(id))return;
    save.roster[id]={id,level:training&&(i+training)%6===0?27:50,realm:4,stars:5,skillLv:5,awakened:true};
  });
  for(const id of ALL_TREASURE_IDS)if(!gearLoss.includes(id))save.treasures[id]={id,level:20,refine:5};
  save.unlockedScrolls=ALL_SCROLL_IDS.filter(id=>!scrollLoss.includes(id));
  save.formation=save.formation.map(id=>save.roster[id]?id:null);
  save.equippedTreasures=save.equippedTreasures.map(id=>save.treasures[id]?id:null);
  save.deckScrolls=save.deckScrolls.filter(id=>save.unlockedScrolls.includes(id));
  return save;
}
function cases(held) {
  // Distinct stages, rosters, substitutes and seed streams; no battle output used here.
  const floors=held?[121,127,132,139,145,148,150,152,135,117,143,128]:[131,142,138,125,154,161,119,130,126,134,141,149];
  const rows=[];
  for(const [i,floor] of floors.entries()) {
    const stage=buildEndlessStage(floor);
    const mode=i<6?'meta_top':i%2?'best_owned':'stage_counter';
    const training=held&&i%3===1?i:0;
    const pool=PLAYABLE_DEITY_IDS.filter((_,j)=>(j*13+i*11+(held?7:0))%23<5);
    const base={missing:i<6?[]:pool,gearLoss:[],scrollLoss:[],training};
    const save=fresh(base);
    const proposals=recommendLineups(save,stage,mode);
    const selected=i<6?[proposals[i]]:proposals;
    for (const rec of selected) {
      const team=rec.playable;
      const ranked=[...team.formation].sort((a,b)=>deityPower(save.roster[b]).total-deityPower(save.roster[a]).total);
      const removed=ranked[held?(i+1)%4:0];
      const missing=[...base.missing,removed];
      const lost={...base,missing,
        gearLoss:i%3===1?[team.equippedTreasures[(i+(held?1:0))%4]]:[],
        scrollLoss:i%3===2?[team.deckScrolls[(i+(held?3:0))%4]]:[]};
      const picks=recommendLineups(fresh(lost),stage,mode);
      rows.push({floor,mode,id:rec.id,base,full:team,lost,removed,
        previous:(picks.find(p=>p.id===rec.id)??picks[0]).playable});
    }
  }
  return rows;
}
// Independent floors and seed stream for a final check after diagnosing
// lost resonance in the first holdout. Test each preset under all three
// loss patterns. No outcome or fitted lineup is used to choose these slots.
async function unseen(reference) {
  const before=await import(pathToFileURL(resolve(REPO_ROOT,'output/v7/bonds-lineups-'+reference,'engine.mjs')));
  const floors=[112,113,114,115,116,118,120,122,123,124,129,133,136,137,140,144,146,147];
  return floors.map((floor,i)=>{
    const stage=buildEndlessStage(floor);
    const base={missing:[],gearLoss:[],scrollLoss:[],training:i%2?i:0};
    const rec=before.recommendLineups(fresh(base),stage,'meta_top')[i%6];
    const full=rec.playable;
    const removed=full.formation[(i+2*Math.floor(i/6))%6];
    const lost={...base,missing:[removed],gearLoss:i<6?[]:[full.equippedTreasures[(i+2)%4]],
      scrollLoss:i<12?[]:[full.deckScrolls[(i+1)%4]]};
    const previous=before.recommendLineups(fresh(lost),stage,'meta_top').find(r=>r.id===rec.id).playable;
    return {floor,mode:'meta_top',id:rec.id,base,full,lost,removed,previous};
  });
}
if(!reference) {
  for(const name of ['train','holdout'])saveResult(name,cases(name==='holdout'));
} else {
  assert.match(reference,/^[a-z0-9_-]+$/);
  const input=replay ? ['bonds-recommend-'+reference,'results.json'] : ['bonds-lineups-'+reference,split+'.json'];
  const source=sealed ? await unseen(reference) : JSON.parse(readFileSync(resolve(REPO_ROOT,'output/v7',...input),'utf8'));
  if(sealed)saveResult('sealed',source);
  const loadout=r=>({formation:r.formation,equippedTreasures:r.gear,deckScrolls:r.deck});
  const rows=!replay ? source : source.sets.map(r=>{
    const base={missing:r.missing,gearLoss:[],scrollLoss:[],training:0};
    return {floor:Number(r.stage.split('-')[1]),mode:r.mode,id:r.id,base,full:loadout(r.main),
      lost:{...base,missing:[...base.missing,r.removed]},removed:r.removed,previous:loadout(r.reranked??r.minusOne)};
  });
  const seeds=replay ? source.seeds : Array.from({length:Number(repeats)},(_,i)=>(sealed?1921751:holdout?826913:13211)+131*i);
  const outcomes=[];
  const cache=new Map();
  function play(save,stage,loadout) {
    const key=JSON.stringify([stage.id,loadout,save.roster]);
    if(cache.has(key))return cache.get(key);
    const s=structuredClone(save);
    applyLineup(s,structuredClone(loadout));
    for(const [type,keys,n] of [['deity',s.formation,6],['treasure',s.equippedTreasures,4],['scroll',s.deckScrolls,4]]) {
      assert.equal(keys.length,n);
      assert.equal(new Set(keys).size,n);
      for(const id of keys)assert.ok(hasCard(s,type,id),type+' '+id);
    }
    const {state}=createBattleState(stage,s,seeds[0]);
    assert.equal(state.hand.length+state.drawPile.length,14);
    const games=seeds.map(seed=>{
      const sim=simulateFullBattle(stage,s,seed,'tactical');
      assert.ok(sim.state.winner&&sim.state.totalCardsPlayed>0);
      return {seed,win:sim.winner==='player',rounds:sim.rounds,hp:sim.avgHpPct};
    });
    const result={...loadout,wins:games.filter(g=>g.win).length,games};
    cache.set(key,result);
    return result;
  }
  for(const row of rows) {
    const st=buildEndlessStage(row.floor);
    const save=fresh(row.lost);
    const picks=recommendLineups(save,st,row.mode);
    const rec=picks.find(p=>p.id===row.id)??picks[0];
    const before=play(save,st,row.previous);
    const after=play(save,st,rec.playable);
    const full=play(fresh(row.base),st,row.full);
    outcomes.push({...row,previous:undefined,full,before,after});
    console.log(row.floor,row.id,DEITIES[row.removed].name,full.wins,before.wins,'→',after.wins);
  }
  function summarize(rows) {
    return Object.fromEntries(['full','before','after'].map(k=>{
      const games=rows.flatMap(r=>r[k].games);
      return [k,{n:games.length,wins:games.filter(g=>g.win).length,
        rounds:games.length?+(games.reduce((n,g)=>n+g.rounds,0)/games.length).toFixed(2):null}];
    }));
  }
  const summary={all:summarize(outcomes),template:summarize(outcomes.filter(r=>r.mode==='meta_top')),
    generated:summarize(outcomes.filter(r=>r.mode!=='meta_top'))};
  saveResult('results',{reference,split,seeds,actualGames:cache.size*seeds.length,summary,outcomes});
  console.log(summary);
}
