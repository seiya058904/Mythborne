// node scripts/v7_sim/recommend.mjs TAG [hard|standard]
// The game generates each lineup before any seed is tried. Neither the save
// nor its list of missing cards depends on the outcome of a rehearsal.
import assert from 'node:assert/strict';
import { snapshot } from './bondSnapshot.mjs';
const [tag, difficulty='hard']=process.argv.slice(2);
if (!['hard','standard'].includes(difficulty)) throw Error('Expected hard|standard');
const {engine,saveResult}=await snapshot('recommend',tag);
const {simulateFullBattle,createBattleState,recommendLineups,formationPower,deityPower,buildEndlessStage,DEITIES,PLAYABLE_DEITY_IDS,ALL_TREASURE_IDS,ALL_SCROLL_IDS,createFreshSave,applyLineup,hasCard}=engine;
const full=createFreshSave(0);
for(const id of PLAYABLE_DEITY_IDS)full.roster[id]={id,level:50,realm:4,stars:5,skillLv:5,awakened:true};
for(const id of ALL_TREASURE_IDS)full.treasures[id]={id,level:20,refine:5};
full.unlockedScrolls=[...ALL_SCROLL_IDS];
const noThree=['tongtian','yuanshi','laojun'];
const missingSets=[[],noThree,[...noThree,'wen_zhong','zhao_gongming','hong_haier'],['tongtian','fuxi','yang_jian','pangu','hong_haier'],['yuanshi','laojun','nuwa','sun_wukong','zhao_gongming','hong_haier']];
function lacking(ids) {
  const save=structuredClone(full);
  save.roster=Object.fromEntries(Object.entries(save.roster).filter(([id])=>!ids.includes(id)));
  save.formation=save.formation.map(id=>ids.includes(id)?null:id);
  return save;
}
const hard=difficulty==='hard';
const floors=hard?[131,142,138,125,154,161]:[97,114,75,130,49,87];
const unique=new Set();
const seeds=Array.from({length:8},(_,i)=>10351+i*187);
const report={difficulty,start:new Date().toISOString(),policy:'tactical',training:'all 50 stars5 realm4 skill5 awakened, relics L20 refine5',floors,seeds,
  comparison:'Remove highest solo power member, ask the same mode for a replacement. Substitute only one hero, keeping other positions, relics and scrolls unchanged. Also run actual re-recommendation if different.',
  sets:[]};
function saveFor(s,team) {
  const applied=structuredClone(s);
  applyLineup(applied,structuredClone(team));
  for(const [type,keys,n] of [['deity',applied.formation,6],['treasure',applied.equippedTreasures,4],['scroll',applied.deckScrolls,4]]) {
    assert.equal(keys.length,n);
    assert.equal(new Set(keys).size,n);
    for(const id of keys)assert.ok(hasCard(applied,type,id),type+' '+id);
  }
  return applied;
}
function games(s,stage) {
  const {state}=createBattleState(stage,s,seeds[0]);
  assert.equal(state.hand.length+state.drawPile.length,14);
  assert.deepEqual(state.units.filter(u=>u.team==='player').map(u=>u.deityId),s.formation);
  const played=seeds.map(seed=>{
    const sim=simulateFullBattle(stage,s,seed,'tactical');
    assert.ok(sim.state.winner);
    assert.ok(sim.state.totalCardsPlayed>0);
    return {seed,win:sim.winner==='player',rounds:sim.rounds,hp:sim.avgHpPct,cards:sim.state.totalCardsPlayed};
  });
  const mean=k=>+(played.reduce((v,r)=>v+r[k],0)/played.length).toFixed(2);
  return {wins:played.filter(x=>x.win).length,rounds:mean('rounds'),hp:mean('hp'),cards:mean('cards'),power:formationPower(s).total,formation:s.formation,gear:s.equippedTreasures,deck:s.deckScrolls,played};
}
function field(missing,mode,stage,rec) {
  const key=rec.playable.formation.slice().sort().join(',');
  if(unique.has(key))return;
  unique.add(key);
  const selected=saveFor(lacking(missing),rec.playable);
  const removed=selected.formation.slice().sort((a,b)=>deityPower(selected.roster[b]).total-deityPower(selected.roster[a]).total)[0];
  const without=lacking([...missing,removed]);
  const backups=recommendLineups(without,stage,mode);
  const alt=backups.find(r=>r.id===rec.id)??backups[0];
  const sub=alt.playable.formation.find(id=>id&&!selected.formation.includes(id));
  assert.ok(sub);
  const adjusted=saveFor(without,{...rec.playable,formation:selected.formation.map(id=>id===removed?sub:id)});
  const row={stage:stage.id,mode,id:rec.id,name:rec.title,missing,removed,sub,main:games(selected,stage),minusOne:games(adjusted,stage)};
  if(JSON.stringify(alt.playable)!==JSON.stringify({formation:adjusted.formation,equippedTreasures:adjusted.equippedTreasures,deckScrolls:adjusted.deckScrolls}))
    row.reranked=games(saveFor(without,alt.playable),stage);
  report.sets.push(row);
  console.log(report.sets.length,stage.id,mode,rec.shortTitle,DEITIES[removed].name,'→',DEITIES[sub].name,row.main.wins,row.minusOne.wins,row.reranked?.wins??'-');
}
const historical=buildEndlessStage(hard?126:96);
for(const rec of recommendLineups(full,historical,'meta_top'))field([],'meta_top',historical,rec);
outer: for(const [i,floor] of floors.entries())for(const [j,missing] of missingSets.entries())for(const mode of ['best_owned','stage_counter']){
  const stage=buildEndlessStage(hard?floors[(i+j+Number(mode==='stage_counter'))%floors.length]:floor);
  for(const rec of recommendLineups(lacking(missing),stage,mode)) {
    field(missing,mode,stage,rec);
    if(unique.size>=25)break outer;
  }
}
assert.ok(unique.size>=(hard?25:15));
const summary={uniqueTeams:unique.size,games:report.sets.reduce((n,r)=>n+(r.reranked?3:2)*seeds.length,0)};
for (const key of ['main','minusOne','reranked','recommendedAfterLoss']) {
  const rows=report.sets.map(r=>key==='recommendedAfterLoss'?(r.reranked??r.minusOne):r[key]).filter(Boolean);
  summary[key]={n:rows.length*seeds.length,wins:rows.reduce((n,r)=>n+r.wins,0),avgRounds:+(rows.reduce((n,r)=>n+r.rounds,0)/rows.length).toFixed(2)};
}
console.log(summary);
saveResult('results',{...report,summary});
saveResult('overview',{summary,seeds,sets:report.sets.map(row=>({
  stage:row.stage,mode:row.mode,name:row.name,
  formation:row.main.formation.map(id=>DEITIES[id].name),
  lost:DEITIES[row.removed].name,sub:DEITIES[row.sub].name,
  mainWins:row.main.wins,swapWins:row.minusOne.wins,rerankedWins:(row.reranked??row.minusOne).wins,
  changedFormation:row.reranked?.formation.map(id=>DEITIES[id].name)
}))});
