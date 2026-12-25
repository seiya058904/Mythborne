/** Shortlist a documented, isolated profile for the uncut 1x recording.
 * node_modules/.bin/vite-node scripts/v3_film_cast.js
 * Only the profile is staged: campaign reward flags are fixtures, while
 * rank progression, ascension trials, deck, opponents and combat are real.
 * MYTHBORNE_CAST_PICK=1:17:15041 replays the selected team:floor:seed
 * without relying on the ranking of the other 31 fights in later builds.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildEndlessStage, CAMPAIGN_STAGES } from '../src/data/campaign';
import { PLAYABLE_DEITY_IDS } from '../src/data/deities';
import { claimBattleVictory, loadOrCreateSlot } from '../src/engine/saveManager';
import { advanceGrowth } from '../src/engine/progression';
import { ascend, trialStage, trialStatus } from '../src/engine/trials';
import { createBattleState, executeArenaRound, pickAutoCardUid, playCard, simulateFullBattle } from '../src/engine/battleEngine';

const store = new Map();
Object.defineProperty(globalThis, 'localStorage', {value:{
  getItem:key=>store.get(key) ?? null, setItem:(key,v)=>store.set(key,v),
}});
const name=process.env.MYTHBORNE_CAST || 'casting-v3';
if (!/^[A-Za-z0-9_-]+$/.test(name)) throw Error('Unsafe folder name');
const out = resolve('output/v3/films',name);
mkdirSync(out, {recursive:true});
const core=['sun_wukong','nezha','yang_jian'];
const teams = [
  ['nezha','sun_wukong',null,'yang_jian','yunxiao','tang_sanzang'],
  ['sun_wukong','nezha',null,'wen_zhong','yang_jian','baize'],
];
const seeds=[2719,8923,15041,63101];
const floors=[11,14,16,17];
const pick=process.env.MYTHBORNE_CAST_PICK;
function lineup(team,floor) {
  store.clear();
  const s=loadOrCreateSlot(0);
  const reward=stage=>claimBattleVictory(s,stage,'fixture-'+stage.id+'-'+s.totalWins);
  for (const stage of CAMPAIGN_STAGES) reward(stage);
  for (let n=1;n<floor;n++) reward(buildEndlessStage(n));
  const repeatedStage=CAMPAIGN_STAGES.at(-1);
  while (s.gold < 53500) reward(repeatedStage);
  s.formation=[...teams[team]];
  s.deckScrolls = ['art_spirit_breath','art_battle_drum','array_zhuxian','guard_tishen'];
  if (s.deckScrolls.some(id=>!s.unlockedScrolls.includes(id))) throw Error('Locked scroll');
  const deployed=s.formation.filter(Boolean);
  for (const id of deployed) {
    if(!PLAYABLE_DEITY_IDS.includes(id) || !s.roster[id]) throw Error('Unavailable character '+id);
    if (!advanceGrowth(s,'deity',id,50-s.roster[id].level)) throw Error('Training '+id);
  }
  for (const id of s.equippedTreasures.filter(Boolean)) if (!advanceGrowth(s,'treasure',id,9)) throw Error('Relic training '+id);
  s.totalBattles=s.totalWins;
  const trials=[];
  for (const id of core) {
    const stage=trialStage(id);
    let complete=false;
    for (const seed of seeds) {
      const {winner,rounds}=simulateFullBattle(stage,s,seed);
      trials.push({id,seed,winner,rounds});
      s.totalBattles++;
      if (winner!=='player') continue;
      s.daoSource=trialStatus(s,id).cost; // staged rehearsal only
      if (!ascend(s,id,()=>true)) throw Error('Unavailable ascension '+id);
      complete=true;
      break;
    }
    if (!complete) return null;
  }
  s.updatedAt=1760000000000;
  return {save:s,trials};
}
function assess(save,stage,seed) {
  const {state}=createBattleState(stage,save,seed);
  const log=[];
  for(let round=0;state.phase!=='finished'&&round<30;round++){
    for(let i=0;i<8&&state.phase==='player_planning';i++) {
      const id=pickAutoCardUid(state);
      if (!id) break;
      log.push(...playCard(state,id).events);
    }
    if(state.phase==='player_planning') log.push(...executeArenaRound(state));
  }
  const casts=log.filter(e=>e.type==='cast');
  const ultHits=[];
  let actor;
  for (const event of log) {
    if (event.type==='cast') {
      actor=event.deityId==='sun_wukong'&&event.skillKind==='ultimate' ? event.casterUid : undefined;
      if(actor)ultHits.push([]);
    }
    if (actor && event.type==='damage' && event.sourceUid===actor && !event.isReaction && !event.isDot && !event.isCounter) {
      ultHits.at(-1).push([event.amount,event.targetUid,event.crit]);
    }
  }
  const brief=casts.map(e=>[e.deityId,e.skillKind,e.skillName,e.awakening]);
  const total=kind=>casts.filter(e=>e.skillKind===kind).length;
  const basics=total('basic'),ultimates=total('ultimate'),exclusives=total('exclusive');
  const cards=state.totalCardsPlayed;
  const fallen=state.units.filter(u=>u.team==='player'&&!u.alive).length;
  const seconds=Math.round(basics*1.15+(ultimates+exclusives)*3.55+cards*1.3+state.round*1.8);
  const complete=ultHits.filter(h=>h.length===3&&h.every(([n])=>n>0)).length;
  const targets=ultHits.some(h=>new Set(h.map(([,id])=>id)).size>1);
  const champions=core.filter(id=>brief.some(([actor,kind])=>actor===id&&kind!=='basic'));
  const gifts=brief.filter(a=>a[3]).length;
  const finisher=brief.at(-1)?.[1]!=='basic';
  const score=(targets?28:0)+Math.min(2,complete)*10+champions.length*16+Math.min(3,gifts)*4+
    (finisher?13:0)+Math.min(4,exclusives)*2-Math.abs(seconds-108)*.6;
  return {stage:stage.id,seed,won:state.winner==='player',rounds:state.round,fallen,basics,ultimates,exclusives,cards,
    seconds,ultHits,brief,complete,targets,champions,gifts,finisher,score,
    events:log.filter(e=>e.type==='phase_transition'||e.type==='guardian_triggered'||e.type==='element_reaction').map(e=>e.type)};
}
const results=[];
for (const floor of floors) {
  const stage=buildEndlessStage(floor);
  for (const team of teams.keys()) {
    const selected=seeds.filter(seed=>!pick || [team,floor,seed].join(':')===pick);
    if (!selected.length) continue;
    const fixture=lineup(team,floor);
    if(!fixture) { console.log('Trial not cleared',team,floor); continue; }
    for(const seed of selected) {
      const row={team,floor,...assess(fixture.save,stage,seed)};
      results.push(row);
      console.log(team,floor,seed,row.won?'W':'L',row.rounds+'r',row.seconds+'s?',row.complete+'x3',
        row.targets?'pursuit':'',row.champions.length+' heroes',row.exclusives+' ex',row.finisher?'strong':'');
    }
  }
}
writeFileSync(resolve(out,'casting.json'),JSON.stringify(results,null,2),{flag:'wx'});
const choice=results.filter(r=>r.won && r.complete && r.champions.length===3 && r.exclusives && r.basics && r.seconds>=75 && r.seconds<=165)
  .sort((a,b)=>b.score-a.score)[0];
if (!choice) throw new Error('No complete three-contact take');
const {team,floor,seed,stage}=choice;
const fixture=lineup(team,floor);
writeFileSync(resolve(out,'cast.json'),JSON.stringify({stage,seed,...fixture,expect:choice},null,2),{flag:'wx'});
console.log('Selected',{team,floor,seed,stage,seconds:choice.seconds});
