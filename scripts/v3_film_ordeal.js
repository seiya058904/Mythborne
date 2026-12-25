/** Deliberately adverse, reproducible V3 accounts for v3_film_ordeal.py.
 * node_modules/.bin/vite-node scripts/v3_film_ordeal.js
 * Campaign flags are staged. All equipment, training and single-use cards
 * are the real ones for the recorded build. No live player profiles touched.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildEndlessStage, CAMPAIGN_STAGES } from '../src/data/campaign';
import { claimBattleVictory, loadOrCreateSlot } from '../src/engine/saveManager';
import { advanceGrowth } from '../src/engine/progression';
import { trialStage, trialStatus } from '../src/engine/trials';
import { simulateFullBattle } from '../src/engine/battleEngine';

const name=process.env.MYTHBORNE_ORDEAL || 'ordeal-input';
if (!/^[A-Za-z0-9_-]+$/.test(name)) throw Error('Unsafe folder name');
const out=resolve('output/v3/films',name);
mkdirSync(out,{recursive:true});
const store=new Map();
Object.defineProperty(globalThis,'localStorage',{value:{
  getItem:key=>store.get(key)??null,setItem:(key,v)=>store.set(key,v),
}});
const account=loadOrCreateSlot(0);
for (const stage of [...CAMPAIGN_STAGES,buildEndlessStage(1),buildEndlessStage(2)]) {
  claimBattleVictory(account,stage,'fixture-'+stage.id);
}
const hero='baize';
if(!advanceGrowth(account,'deity',hero,50-account.roster[hero].level)) throw Error('Training');
account.formation=[hero,null,null,null,null,null];
account.deckScrolls=[];
account.totalBattles=account.totalWins;
account.updatedAt=1760000000000;
account.daoSource=trialStatus(account,hero).cost;
if(trialStatus(account,hero).state!=='ready') throw Error('Fixture has insufficient level or source');

function write(id,stage,save) {
  const seed=2719;
  const {state,winner,rounds,avgHpPct}=simulateFullBattle(stage,save,seed);
  const cards=state.totalCardsPlayed;
  if(winner!=='enemy'||!cards||cards!==state.exhaustPile.length||
     state.drawPile.length+state.hand.length+state.discardPile.length||
     (id==='cap'?rounds!==25||avgHpPct<=0:rounds<2||avgHpPct>0)) throw Error('Fixture changed: '+id);
  const expected={winner,rounds,avgHpPct,cards,endHp:state.units.map(u=>[u.uid,u.hp]),rngState:state.rngState};
  const profile={save,seed,hero,stage:stage.id,expected};
  writeFileSync(resolve(out,id+'.json'),JSON.stringify(profile,null,2),{flag:'wx'});
  console.log(id,stage.id,rounds,'rounds',avgHpPct+'% HP',cards,'cards exhausted');
}

write('trial',trialStage(hero),{...account,equippedTreasures:[null,null,null]});
for(const id of account.equippedTreasures.filter(Boolean)) {
  if(!advanceGrowth(account,'treasure',id,9)) throw Error('Relic training');
}
write('cap',buildEndlessStage(3),account);
