/** Build a documented, isolated demonstration profile and shortlist a few seeded
 * battles. This is a film casting tool, not a difficulty or balance experiment.
 * Run from the repo root with node_modules/.bin/vite-node scripts/v3_film_cast.js.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CAMPAIGN_STAGES } from '../src/data/campaign';
import { claimBattleVictory, loadOrCreateSlot, openBoosterPack, openTreasureVault } from '../src/engine/saveManager';
import { advanceGrowth } from '../src/engine/progression';
import { createBattleState, executeArenaRound, pickAutoCardUid, playCard } from '../src/engine/battleEngine';

const store = new Map();
Object.defineProperty(globalThis, 'localStorage', {value:{
  getItem:key=>store.get(key) ?? null, setItem:(key,v)=>store.set(key,v),
}});
const out = resolve('output/v3/films');
mkdirSync(out, {recursive:true});
const teams = [
  ['nezha','sun_wukong',null,'yang_jian','yunxiao','baize'],
  ['nezha','sun_wukong',null,'hou_yi','yuanshi','guanyin'],
];
const base = loadOrCreateSlot(0);
for (const stage of CAMPAIGN_STAGES) claimBattleVictory(base,stage,'demo-'+stage.id);
base.totalBattles = base.totalWins;
let roll = 1234;
const random = () => ((roll=(Math.imul(roll,1664525)+1013904223)>>>0)/4294967296);
for (const tier of Object.keys(base.freePacks)) {
  while (base.freePacks[tier]) if (!openBoosterPack(base,tier,random).ok) throw new Error(tier);
}
for (const tier of Object.keys(base.freeTreasurePacks)) {
  while (base.freeTreasurePacks[tier]) if (!openTreasureVault(base,tier,random).ok) throw new Error(tier);
}
const missing = () => teams.flat().filter(id=>id && !base.roster[id]);
while (missing().length && base.jade >= 420 && openBoosterPack(base,'primordial',random).ok) { /* legal paid pulls */ }
if (missing().length) throw new Error('Missing cast '+missing().join(', '));
base.deckScrolls = ['art_spirit_breath','art_battle_drum','array_zhuxian','guard_tishen'];
if (base.deckScrolls.some(id=>!base.unlockedScrolls.includes(id))) throw new Error('Locked scroll');
base.updatedAt = 1760000000000;

function lineup(team, level) {
  const s=structuredClone(base);
  s.formation=teams[team];
  for (const id of s.formation.filter(Boolean)) {
    if (!advanceGrowth(s,'deity',id,level-s.roster[id].level)) throw new Error('Insufficient training '+id);
  }
  for (const id of s.equippedTreasures) if (!advanceGrowth(s,'treasure',id,4)) throw new Error('Insufficient relic training '+id);
  return s;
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
    if (actor && event.type==='damage' && event.sourceUid===actor && !event.isReaction && !event.isDot) {
      ultHits.at(-1).push(event.amount);
    }
  }
  const brief=casts.map(e=>[e.deityId,e.skillKind,e.skillName]);
  const total=kind=>casts.filter(e=>e.skillKind===kind).length;
  const basics=total('basic'),ultimates=total('ultimate'),exclusives=total('exclusive');
  const cards=state.totalCardsPlayed;
  const fallen=state.units.filter(u=>u.team==='player'&&!u.alive).length;
  const seconds=Math.round(basics*1.1+(ultimates+exclusives)*3.4+cards*1.3+state.round*1.8);
  return {stage:stage.id,seed,won:state.winner==='player',rounds:state.round,fallen,basics,ultimates,exclusives,cards,
    seconds,ultHits,brief,events:log.filter(e=>e.type==='phase_transition'||e.type==='guardian_triggered'||e.type==='element_reaction').map(e=>e.type)};
}
const results=[];
for (const [stageId,level] of [['3-3',14],['4-3',18],['4-3',20]]) {
  const stage=CAMPAIGN_STAGES.find(s=>s.id===stageId);
  for (const team of [0,1]) {
    const s=lineup(team,level);
    for(const seed of [2719,8923,15041]) {
      const row={team,level,...assess(s,stage,seed)};
      results.push(row);
      console.log([team,level,stageId,seed,row.won?'W':'L',row.rounds+'r',row.fallen+' fallen',
        row.basics+'/'+row.ultimates+'/'+row.exclusives,row.seconds+'s?',JSON.stringify(row.ultHits)].join(' '));
    }
  }
}
writeFileSync(resolve(out,'casting.json'),JSON.stringify(results,null,2));
// The opening exclusive, two complete three-impact ultimates and a strong
// finisher make phase changes and damage readability observable in one take.
const choice=results.filter(r=>r.won && r.ultHits.length>=2 && r.ultHits.every(a=>a.length===3&&a.every(n=>n>0))
    && r.brief.some(([actor,kind])=>actor==='sun_wukong'&&kind==='exclusive')
    && r.brief.at(-1)[1]==='ultimate' && r.basics)
  .sort((a,b)=>Math.abs(a.seconds-108)-Math.abs(b.seconds-108))[0];
if (!choice) throw new Error('No complete three-contact take');
const {team,level,seed,stage}=choice;
writeFileSync(resolve(out,'cast.json'),JSON.stringify({stage,seed,save:lineup(team,level),expect:choice},null,2));
console.log('Selected',{team,level,seed,stage});
