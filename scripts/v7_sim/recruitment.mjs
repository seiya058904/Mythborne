// From the repository root:
// node scripts/v7_sim/recruitment.mjs check26 base 2048
// node scripts/v7_sim/recruitment.mjs check32 current 2048
// Both modes call the actual reward and pack APIs. No real save is read or written.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const root = fileURLToPath(new URL('../../', import.meta.url));
const work = resolve(root, 'output/v7/external-b/B011');
const [tag, version = 'current', sample = '2048'] = process.argv.slice(2);
const N = Number(sample);
assert.ok(tag && /^[a-z\d_-]+$/i.test(tag) && ['base', 'current'].includes(version));
assert.ok(Number.isSafeInteger(N) && N > 0 && N <= 20000);
const file = resolve(work, 'sim', tag + '.json');
assert.ok(!existsSync(file), 'Use an unused run name');
mkdirSync(resolve(work,'sim'), {recursive:true});
const db = new Map();
Object.defineProperty(globalThis, 'localStorage', {value:{
  getItem:key=>db.get(key) ?? null, setItem:(key,val)=>db.set(key,String(val)), removeItem:key=>db.delete(key),
}});
const baseline = resolve(work, 'baseline26.cjs');
const previous = createRequire(import.meta.url)(baseline);
let code, e;
if (version === 'base') {
  code = readFileSync(baseline);
  e = previous;
} else {
  const {build} = await import('esbuild');
  const modules = ['engine/saveManager','engine/campaignPlan','engine/progression','engine/trials','data/campaign','data/deities','data/apotheosis','data/packs'];
  const bundle = await build({format:'esm',platform:'node',bundle:true,write:false,stdin:{
    resolveDir:root,contents:modules.map(m=>"export * from './src/"+m+".ts'").join(';'),
  }});
  code = Buffer.from(bundle.outputFiles[0].contents);
  e = await import('data:text/javascript;base64,'+code.toString('base64'));
}
const tiers = ['bronze','epic','primordial'];
const pool = e.SUMMON_DEITY_IDS;
const red = pool.filter(id=>e.DEITIES[id].rarity===4);
const leaders = ['tongtian','yuanshi','laojun'];
const rare = ['hongjun','luohou'].filter(id=>pool.includes(id));
const added = ['xifang','donghuang','yuhuang','kunpeng'].filter(id=>pool.includes(id));
const tracked = [...new Set([...red,'fuxi',...added])];
const oldPool = previous.SUMMON_DEITY_IDS;
assert.equal(e.PLAYABLE_DEITY_IDS.length,version==='base'?26:32);
assert.equal(pool.length,version==='base'?22:28);
assert.equal(new Set(pool).size,pool.length);
assert.equal(oldPool.length,22);
assert.deepEqual(new Set(pool),new Set([...oldPool,...rare,...added]));
assert.ok(!pool.includes('boss_luohou'));
if(version==='current'){
  assert.deepEqual([...added,'fuxi'].map(id=>e.DEITIES[id].rarity),[4,3,3,3,3]);
  assert.equal(e.DEITIES.guanyin.name,'观音菩萨');
  assert.equal(e.HERO_PITY.red,60);
  assert.equal(e.HERO_PITY.gold,5);
}
const ordinaryRed=red.filter(id=>!rare.includes(id));
const goals=e.ORIGIN_TARGETS??[];
const fixed = [4200,16800,42000];
const out = {
  tag, version, accountsPerScenario:N, node:process.version, engine:createHash('sha256').update(code).digest('hex'),
  seed:'mulberry32(0x61c0ffee + i * 65537), i=0..N-1',
  playable:e.PLAYABLE_DEITY_IDS.length,pool:pool.length,red,tiers:e.PACK_TIERS,pity:e.HERO_PITY,
  additions:added,oldPool,pair:rare,tracked,
  sourceChance:e.sourceChance,resources:{},scenarios:{},firstAcquisition:{},bounds:{},milestones:{},
};
function stream(i) {
  let s=(0x61c0ffee+i*65537)>>>0;
  return ()=>{
    let t=s=(s+0x6d2b79f5)>>>0;
    t=Math.imul(t^t>>>15,t|1);
    t^=t+Math.imul(t^t>>>7,t|61);
    return ((t^t>>>14)>>>0)/4294967296;
  };
}
const sum = list=>list.reduce((a,b)=>a+b,0);
const rate=(n,d)=>d?+(100*n/d).toFixed(4):null;
function stats(values,n=values.length){
  const a=[...values].sort((x,y)=>x-y);
  const q=p=>a[Math.ceil(n*p)-1]??null;
  return {p10:q(.1),p50:q(.5),p90:q(.9),p95:q(.95),p99:q(.99)};
}
function fresh(){ db.clear(); return e.createFreshSave(0); }
const pairCosts=rare.map(id=>e.trialStatus(fresh(),id).cost);
const ascensionBudget=sum(pairCosts);
const oneCost=Math.min(...pairCosts);
const individualCosts=[...new Set(e.PLAYABLE_DEITY_IDS.map(id=>e.trialStatus(fresh(),id).cost))].sort((a,b)=>a-b);
const stages = [...e.CAMPAIGN_STAGES,...Array.from({length:81},(_,i)=>e.buildEndlessStage(i+1))];
const finalBoss = e.CAMPAIGN_STAGES.at(-1);
const gifts = save=>sum(tiers.map(t=>save.freePacks[t]*e.PACK_TIERS[t].cardsPerPack));
function record(save,stage){
  const next=stage&&e.stagePrizes(save,stage);
  const id=stage?.id??'start';
  out.resources[id]={gold:save.gold,jade:save.jade,source:save.daoSource,free:{...save.freePacks},
    freeRelics:{...save.freeTreasurePacks},cards:gifts(save),owned:Object.keys(save.roster).length,
    origin:sum(tiers.map(t=>save.freePacks[t]*(e.PACK_TIERS[t].originStep??0))),
    repeat:stage?{gold:next.gold,jade:next.jade}:undefined};
}
{
  const s=fresh();
  record(s);
  for(const stage of stages){
    assert.equal(e.nextStage(s).id,stage.id);
    const p=e.claimBattleVictory(s,stage,'verify-'+stage.id);
    assert.ok(p.firstClear);
    assert.equal(e.claimBattleVictory(s,stage,'verify-'+stage.id).alreadyClaimed,true);
    record(s,stage);
  }
  const over=e.claimBattleVictory(s,stages.at(-1),'repeat-'+stages.at(-1).stageNum);
  assert.ok(!over.firstClear && !over.source && !over.bonusPack && !over.bonusTreasurePack);
  const repeat=e.claimBattleVictory(s,finalBoss,'repeat-5');
  assert.ok(!repeat.firstClear && !repeat.source && !repeat.bonusPack && !repeat.bonusTreasurePack);
  out.repeat={campaign:repeat,previousEndless:over};
  console.log('15 stages',out.resources['5-3']);
}
function probe(){
  const b=out.bounds;
  const p=e.HERO_PITY;
  function pack(s,t,rng=()=>0){
    const result=e.openBoosterPack(s,t,rng);
    assert.ok(result.ok);
    return result;
  }
  function owner(s,id){s.roster[id]={id,level:1,realm:0,skillLv:1,stars:1};}
  const low=fresh();
  low.pityEpic=p.gold-2;
  const early=pack(low,'bronze');
  assert.equal(low.pityEpic,1);
  assert.deepEqual(early.pulls.map(x=>x.rarity),[2,2,3]);
  b.goldFloor=p.gold;
  b.duplicateGrowth=[2,3,4].map(r=>e.duplicateGrowth(e.RARITY_INFO[r].shardValue));
  if(version==='current'){
    b.previousTraining=Object.fromEntries(previous.PLAYABLE_DEITY_IDS.map(id=>{
      const {level,cost}=previous.trialStatus(previous.createFreshSave(0),id);
      const gold=sum(Array.from({length:level-1},(_,i)=>previous.growthCost('deity',i+1,id)));
      return [id,{level,cost,gold,grade:previous.ASCENSIONS[id].rank}];
    }));
  }
  // Fixture balances are only used for boundary checks and never for
  // a simulated account. Resolve all price points through the live APIs.
  b.training=Object.fromEntries(e.PLAYABLE_DEITY_IDS.map(id=>{
    const s=fresh();
    const {level,cost}=e.trialStatus(s,id);
    assert.ok(level>1&&cost>0);
    const gold=sum(Array.from({length:level-1},(_,i)=>e.growthCost('deity',i+1,id)));
    const grade=rare.includes(id)?'ultimate':e.ASCENSIONS[id].rank;
    owner(s,id);
    s.roster[id].level=level-1;
    s.daoSource=cost;
    assert.equal(e.trialStatus(s,id).state,'train');
    assert.equal(e.ascend(s,id,e.saveSlot),false);
    s.roster[id].level=level;
    e.applyGrowthRank(s.roster[id]);
    s.daoSource=cost-1;
    assert.equal(e.trialStatus(s,id).state,'source');
    assert.equal(e.ascend(s,id,e.saveSlot),false);
    assert.equal(s.daoSource,cost-1);
    s.daoSource=cost;
    assert.equal(e.trialStatus(s,id).state,'ready');
    assert.equal(e.ascend(s,id,e.saveSlot),true);
    const saved=e.loadSlot(0);
    assert.equal(saved.daoSource,0);
    assert.equal(e.trialStatus(saved,id).state,'complete');
    assert.equal(e.ascend(saved,id,e.saveSlot),false);
    return [id,{level,cost,gold,grade}];
  }));
  for(const t of tiers){
    const def=e.PACK_TIERS[t];
    const n=def.cardsPerPack;
    const s=fresh();
    s.pityLegend=p.red-1;
    s.pityEpic=p.gold-1;
    for(const id of ordinaryRed)owner(s,id);
    const r=pack(s,t);
    const hit=r.pulls.filter(x=>x.rarity===4);
    assert.equal(hit.length,1);
    assert.ok(ordinaryRed.includes(hit[0].deityId));
    assert.equal(hit[0].growthGained,b.duplicateGrowth[2]);
    assert.equal(s.pityLegend,n-1);
    assert.equal(s.pityEpic,n-1);
    assert.equal(r.source,1);
    const near=fresh();
    near.pityLegend=p.red-n-1;
    const noHit=pack(near,t);
    assert.ok(noHit.pulls.every(x=>x.rarity<4));
    assert.equal(near.pityLegend,p.red-1);
    if(def.guaranteeMinRarity)assert.ok(noHit.pulls.some(x=>x.rarity>=def.guaranteeMinRarity));
    const poor=fresh();
    poor.freePacks[t]=0;
    poor.jade=def.costJade-1;
    const snap=structuredClone(poor);
    assert.equal(e.openBoosterPack(poor,t,()=>0).ok,false);
    assert.deepEqual(poor,snap);
    const natural=pack(fresh(),t,()=>.999999);
    assert.ok(natural.pulls.every(x=>x.rarity===4));
    assert.equal(natural.source,0);
    const row=b[t]={redFloor:p.red,packFloor:def.guaranteeMinRarity??2,
      expectedSourcePerRepeat:out.resources['5-3'].repeat.jade/def.costJade*e.sourceChance[t]};
    if(!goals.length)continue;
    const state=fresh();
    const odds=()=>e.heroOdds(state,t).rates;
    assert.ok(Math.abs(sum(odds().map(x=>x.chance))-1)<1e-12);
    row.freshNextPct=Object.fromEntries(odds().map(x=>[x.id,x.chance*100]));
    // For every adjacent ordinary pair give the rarer hero the unowned
    // advantage while the more common hero is already on the roster.
    // The order must survive even that least favourable ownership case.
    row.order={};
    for(const grade of [2,3,4]){
      const sorted=odds().filter(x=>x.rarity===grade&&!rare.includes(x.id))
        .sort((a,b)=>a.chance-b.chance).map(x=>x.id);
      row.order[grade]=sorted;
      for(let i=1;i<sorted.length;i++){
        const custom=fresh();
        custom.roster={};
        owner(custom,sorted[i]);
        const rates=Object.fromEntries(e.heroOdds(custom,t).rates.map(x=>[x.id,x.chance]));
        assert.ok(rates[sorted[i-1]]<rates[sorted[i]],sorted[i-1]+' vs '+sorted[i]);
      }
    }
    state.pityLegend=p.red-1;
    for(const id of ordinaryRed)owner(state,id);
    for(const {id,share} of goals){
      const chance=odds().find(x=>x.id===id).chance;
      assert.ok(Math.abs(chance-def.weights[4]/100*share)<1e-14);
      owner(state,id);
      assert.equal(odds().find(x=>x.id===id).chance,chance);
    }
    assert.ok(Math.abs(sum(odds().map(x=>x.chance))-1)<1e-12);
    // A normal pity and collecting all ordinary reds must never widen
    // the two natural intervals. Test each side of both actual RNG cutoffs.
    let boundary=1;
    for(const {id,share} of [...goals].reverse()){
      const width=def.weights[4]/100*share;
      const cutoff=boundary-width;
      for(const x of [boundary-1e-10,cutoff+1e-10,cutoff-1e-10]){
        const check=fresh();
        for(const seen of ordinaryRed)owner(check,seen);
        check.pityLegend=p.red-1;
        let first=true;
        const draw=pack(check,t,()=>{const value=first?x:0;first=false;return value;});
        assert.equal(draw.pulls.some(p=>p.deityId===id),x>cutoff);
      }
      boundary=cutoff;
    }
    row.guarantees={};
    for(const {id,goal} of goals){
      const save=fresh();
      for(const prior of goals)if(prior.goal<goal)owner(save,prior.id);
      save.originProgress=goal-def.originStep-1;
      const pre=pack(save,t);
      assert.ok(pre.pulls.every(x=>!x.pityTarget&&x.deityId!==id));
      assert.equal(save.originProgress,goal-1);
      save.pityLegend=p.red-1;
      save.pityEpic=p.gold-1;
      assert.equal(e.heroOdds(save,t).rates.find(x=>x.id===id).chance,1);
      const due=pack(save,t);
      assert.deepEqual(due.pulls.filter(x=>x.pityTarget).map(x=>x.deityId),[id]);
      assert.equal(save.pityLegend,n-1);
      assert.equal(save.pityEpic,n-1);
      assert.equal(save.originProgress,Math.min(e.ORIGIN_LIMIT,goal-1+def.originStep));
      assert.equal(e.loadSlot(0).originProgress,save.originProgress);
      // Hero was already obtained before crossing. No second forced copy.
      save.originProgress=goal-1;
      if(save.jade<def.costJade)e.claimBattleVictory(save,finalBoss,'probe-currency');
      const beyond=pack(save,t);
      assert.ok(beyond.pulls.every(x=>!x.pityTarget&&x.deityId!==id));
      const exact=fresh();
      for(const prior of goals)if(prior.goal<goal)owner(exact,prior.id);
      exact.originProgress=goal-def.originStep;
      assert.ok(pack(exact,t).pulls.some(x=>x.pityTarget&&x.deityId===id));
      assert.equal(exact.originProgress,goal);
      row.guarantees[id]={goal,pre:goal-1,crossedFrom:goal-1,exact:exact.originProgress,once:true};
    }
  }
  if(!goals.length)return;
  b.migration=probeMigration(pack);
}
// Start with the real pre-update save writer, then perform two read/write
// cycles through the current engine before resolving a guaranteed draw.
function probeMigration(pack){
  db.clear();
  const raw=previous.createFreshSave(0);
  raw.formation.fill(null);
  raw.deckScrolls=[];
  raw.pityLegend=previous.HERO_PITY.red-1;
  raw.pityEpic=previous.HERO_PITY.gold-1;
  raw.totalPulls=2300;
  raw.daoSource=12;
  raw.roster.fuxi={id:'fuxi',level:50,realm:4,skillLv:5,stars:5,awakened:true};
  raw.formation[2]='fuxi';
  assert.ok(previous.saveSlot(raw));
  const fields=['formation','deckScrolls','roster','gold','jade','freePacks','freeTreasurePacks',
    'daoSource','pityLegend','pityEpic','totalPulls','totalWins','totalBattles'];
  let old;
  for(let round=0;round<3;round++){
    old=e.loadSlot(0);
    for(const key of fields)assert.deepEqual(old[key],raw[key],key);
    assert.equal(old.originProgress,0);
    assert.equal(e.trialStatus(old,'fuxi').state,'complete');
    assert.ok(e.saveSlot(old));
  }
  // From 34 to 59 with no red. There is enough starting jade to buy
  // five bronze packs after the two gifts. The next pack is free.
  for(const t of ['epic',...Array(7).fill('bronze')]){
    assert.ok(pack(old,t).pulls.every(x=>x.rarity<4));
  }
  assert.equal(old.pityLegend,59);
  const before=old.pityLegend;
  const progress=old.originProgress;
  old=e.loadSlot(0);
  assert.equal(old.pityLegend,before);
  assert.equal(old.originProgress,progress);
  const hits=pack(old,'primordial').pulls.filter(x=>x.rarity===4);
  assert.equal(hits.length,1);
  assert.ok(ordinaryRed.includes(hits[0].deityId));
  assert.equal(old.pityLegend,e.PACK_TIERS.primordial.cardsPerPack-1);
  assert.equal(old.totalPulls,raw.totalPulls+30);
  // Force a genuine repeat of the held hero by choosing the midpoint of
  // the conditional deity interval. This is a boundary fixture, not a sample.
  old.pityEpic=e.HERO_PITY.gold-1;
  const list=e.heroOdds(old,'bronze').rates.filter(x=>x.rarity===3);
  const index=list.findIndex(x=>x.id==='fuxi');
  assert.ok(index>=0);
  const midpoint=(sum(list.slice(0,index).map(x=>x.chance))+.5*list[index].chance)/sum(list.map(x=>x.chance));
  let counter=0;
  const gold=old.gold;
  const draws=pack(old,'bronze',()=>counter++===1?midpoint:0).pulls;
  const duplicate=draws.find(x=>x.deityId==='fuxi');
  assert.ok(duplicate&&!duplicate.isNew&&duplicate.rarity===3);
  assert.equal(duplicate.growthGained,e.duplicateGrowth(e.RARITY_INFO[3].shardValue));
  assert.equal(old.gold,gold+sum(draws.map(x=>x.growthGained)));
  assert.deepEqual(e.loadSlot(0).roster.fuxi,raw.roster.fuxi);
  // Missing heroes and empty slots must also remain missing/empty.
  db.clear();
  const bare=previous.createFreshSave(1);
  bare.formation.fill(null);
  bare.deckScrolls=[];
  assert.ok(previous.saveSlot(bare));
  const empty=e.loadSlot(1);
  for(const key of fields)assert.deepEqual(empty[key],bare[key],key);
  assert.equal(e.loadSlot(2),null);
  const candidate=previous.createFreshSave(2);
  const {level,cost}=previous.trialStatus(candidate,'fuxi');
  candidate.roster.fuxi={id:'fuxi',level,realm:4,skillLv:5,stars:5};
  candidate.daoSource=cost;
  const from=previous.trialStatus(candidate,'fuxi');
  assert.equal(from.state,'ready');
  assert.ok(previous.saveSlot(candidate));
  const updated=e.loadSlot(2);
  const to=e.trialStatus(updated,'fuxi');
  assert.equal(updated.daoSource,cost);
  assert.equal(updated.roster.fuxi.level,level);
  assert.equal(to.state,to.cost>cost?'source':'ready');
  return {startingPity:raw.pityLegend,before,guaranteedAt:e.HERO_PITY.red,
    lifetime:raw.totalPulls,startingProgress:0,emptySlotsRetained:true,roundTrips:3,
    fuxi:{before:previous.DEITIES.fuxi.rarity,after:e.DEITIES.fuxi.rarity,eligibility:{from,to},
      retained:raw.roster.fuxi,duplicateGrowth:duplicate.growthGained},
    assetsUnchanged:true};
}
probe();
const startingStates=new Map();
function account(index,count=0){
  if(!startingStates.has(count)){
    const s=fresh();
    for(const stage of stages.slice(0,count))e.claimBattleVictory(s,stage,'pass-'+stage.id);
    startingStates.set(count,s);
  }
  db.clear();
  const save=structuredClone(startingStates.get(count));
  const rng=stream(index);
  const log={save,rng,first:{},pulls:0,epic:0,red:0,blue:0,dupes:0,growth:0,sources:0,
    paid:0,byId:{},forced:{},paidById:{},paidRed:0,paidCards:0,paidSources:0,giftGold:save.gold,initialJade:save.jade};
  for(const tier of tiers)while(save.freePacks[tier])open(log,tier);
  return log;
}
function open(log,tier){
  const s=log.save, free=!!s.freePacks[tier];
  const pack=e.PACK_TIERS[tier];
  const result=e.openBoosterPack(s,tier,log.rng);
  if(!result.ok)throw Error('Not funded: '+tier);
  log.paid+=free?0:pack.costJade;
  log.sources+=result.source??0;
  if(!free)log.paidSources+=result.source??0;
  for(const p of result.pulls){
    const id=p.deityId;
    if(p.pityTarget){
      assert.ok(p.isNew);
      log.forced[id]=true;
    }
    if(!free){
      log.paidById[id]=(log.paidById[id]??0)+1;
      if(p.rarity===4)log.paidRed++;
      log.paidCards++;
    }
    log.byId[id]=(log.byId[id]??0)+1;
    log.pulls++;
    if(p.rarity===4)log.red++;
    else if(p.rarity===3)log.epic++;
    else log.blue++;
    if(p.isNew)log.first[id]=log.paid;
    else log.dupes++;
    log.growth+=p.growthGained;
  }
}
function spendTo(log,tier,budget){
  const price=e.PACK_TIERS[tier].costJade;
  while(log.paid+price<=budget)open(log,tier);
}
function add(bucket,log){
  const s=log.save;
  assert.equal(log.pulls,s.totalPulls);
  assert.equal(s.gold,log.giftGold+log.growth);
  const trinity=leaders.filter(id=>s.roster[id]).length;
  const pair=rare.filter(id=>s.roster[id]).length;
  const row={paid:log.paid,draws:log.pulls,red:log.red,epic:log.epic,low:log.blue,dupes:log.dupes,
    paidCards:log.paidCards,paidRed:log.paidRed,paidSources:log.paidSources,
    enoughForOne:+(s.daoSource>=oneCost),enoughForBoth:+(s.daoSource>=ascensionBudget),
    oldPool:+oldPool.every(id=>s.roster[id]),ordinaryRed:+ordinaryRed.every(id=>s.roster[id]),
    growth:log.growth,dao:s.daoSource,daoRoll:log.sources,roster:Object.keys(s.roster).length,
    allRed:+red.every(id=>s.roster[id]),allSummon:+pool.every(id=>s.roster[id]),
    trinity:+(trinity===3),anyTrinity:+(trinity>0),anyRed:+(log.red>0)};
  if(rare.length)Object.assign(row,{anyNew:+(pair>0),bothNew:+(pair===2)});
  if(added.length){
    row.anyAdded=+added.some(id=>s.roster[id]);
    row.allAdded=+added.every(id=>s.roster[id]);
  }
  for(const cost of individualCosts)row['sourceAt'+cost]=+(s.daoSource>=cost);
  for(const [key,x] of Object.entries(row))(bucket[key]??=[]).push(x);
  for(const id of tracked){
    (bucket['has_'+id]??=[]).push(+!!s.roster[id]);
    (bucket['forced_'+id]??=[]).push(+!!log.forced[id]);
    (bucket['paid_'+id]??=[]).push(log.paidById[id]??0);
    (bucket['draw_'+id]??=[]).push(log.byId[id]??0);
  }
}
function summary(b){
  const pct=keys=>Object.fromEntries(keys.map(k=>[k,rate(sum(b[k]),N)]));
  assert.equal(b.draws.length,N);
  return {
    cost:b.paid[0],draws:b.draws[0],cards:sum(b.draws),
    paidCards:b.paidCards[0],paidRedPct:rate(sum(b.paidRed),sum(b.paidCards)),
    rarityPct:['low','epic','red'].map(k=>rate(sum(b[k]),sum(b.draws))),
    ownsPct:pct(['anyRed','anyTrinity','trinity','ordinaryRed','oldPool','allRed','allSummon',...(rare.length?['anyNew','bothNew','anyAdded','allAdded']:[])]),
    byId:Object.fromEntries(tracked.map(id=>[id,{ownsPct:rate(sum(b['has_'+id]),N),count:sum(b['draw_'+id]),
      forced:sum(b['forced_'+id]),naturalOwners:sum(b['has_'+id])-sum(b['forced_'+id]),
      paidCount:sum(b['paid_'+id]),paidDrawPct:rate(sum(b['paid_'+id]),sum(b.paidCards)),
      drawPct:rate(sum(b['draw_'+id]),sum(b.draws))}])),
    sourceByCostPct:Object.fromEntries(individualCosts.map(cost=>[cost,rate(sum(b['sourceAt'+cost]),N)])),
    sourceCoveragePct:ascensionBudget?pct(['enoughForOne','enoughForBoth']):undefined,
    stats:Object.fromEntries(['roster','red','dupes','growth','dao','daoRoll','paidSources'].map(k=>[k,stats(b[k])])),
  };
}
function checkpoint(key,b){
  const result=out.scenarios[key]=summary(b);
  console.log(key,result.cost,result.draws,'red%',result.rarityPct[2],'anyRed%',result.ownsPct.anyRed,
    'trinity%',result.ownsPct.trinity,'all%',result.ownsPct.allSummon,'new%',result.ownsPct.anyNew??'-',
    'dao',result.stats.dao.p50,'growth',result.stats.growth.p50);
}
function scenario(name,count,spending){
  const bucket={};
  for(let i=0;i<N;i++){
    const log=account(i,count);
    if(spending)spendTo(log,spending,log.initialJade);
    add(bucket,log);
  }
  checkpoint(name,bucket);
}
scenario('starterFree',0);
scenario('storyFree',15);
scenario('endless6Free',21);
scenario('endless18Free',33);
for(const tier of tiers)scenario('story-'+tier,15,tier);
const story=out.resources['5-3'];
const giftProgress=story.origin;
out.giftProgress=giftProgress;
if(ascensionBudget){
  // These are conditional reward sums, not proof that any floor can be cleared.
  const entries=Object.entries(out.resources);
  const firstStage=fn=>entries.find(([,r])=>fn(r))?.[0]??null;
  out.firstFixedSource=Object.fromEntries(individualCosts.map(cost=>[cost,firstStage(r=>r.source>=cost)]));
  out.guaranteedSource={
    one:firstStage(r=>r.source>=oneCost),
    both:firstStage(r=>r.source>=ascensionBudget),
  };
  out.endlessCoverage=Object.fromEntries(tiers.map(t=>{
    const def=e.PACK_TIERS[t];
    return [t,Object.fromEntries(goals.map(({id,goal})=>[id,firstStage(r=>
      r.origin+Math.floor(r.jade/def.costJade)*def.originStep>=goal)]))];
  }));
}
// Independent per-card probabilities, with one skipped natural roll on the first
// card of a pack that guarantees a still-missing hero. Track all ownership masks.
function earlyChance(tier){
  let mass=[1,0,0,0],progress=0;
  const probs={};
  function packOdds(t){
    const p=e.PACK_TIERS[t];
    progress+=p.originStep;
    const due=goals.findIndex(({goal})=>progress>=goal&&progress-p.originStep<goal);
    if(due>=0)probs[goals[due].id]=100*sum(mass.filter((_,state)=>state&(1<<due)));
    const chance=goals.map(({share})=>p.weights[4]/100*share);
    for(let j=0;j<p.cardsPerPack;j++){
      const next=[0,0,0,0];
      mass.forEach((v,state)=>{
        if(j===0&&due>=0&&!(state&(1<<due)))next[state|(1<<due)]+=v;
        else {
          next[state]+=v*(1-sum(chance));
          chance.forEach((c,k)=>next[state|(1<<k)]+=v*c);
        }
      });
      mass=next;
    }
  }
  if(goals.length){
    for(const t of tiers)for(let i=0;i<story.free[t];i++)packOdds(t);
    while(progress<e.ORIGIN_LIMIT)packOdds(tier);
    assert.ok(Math.abs(mass[3]-1)<1e-10);
  }
  return probs;
}
// These are already owned before opening story gifts.
const fixedHeroes=fresh();
for(const stage of e.CAMPAIGN_STAGES)e.claimBattleVictory(fixedHeroes,stage,'fixed-'+stage.id);
const stillNeeded=ids=>ids.filter(id=>!fixedHeroes.roster[id]);
function comparison(tier){
  const pack=e.PACK_TIERS[tier];
  const milestones=out.milestones[tier]={};
  const theoretical=earlyChance(tier);
  for(const {id,goal} of goals){
    const packs=Math.ceil((goal-giftProgress)/pack.originStep);
    const cost=packs*pack.costJade;
    const repeatWins=Math.max(0,Math.ceil((cost-story.jade)/story.repeat.jade));
    milestones[id]={goal,packs,cost,repeatWins,earlyPct:theoretical[id],
      progress:Math.min(e.ORIGIN_LIMIT,giftProgress+packs*pack.originStep),draws:story.cards+pack.cardsPerPack*packs};
  }
  const checkpoints=[...new Set([...fixed,...Object.values(milestones).map(m=>m.cost)])].sort((a,b)=>a-b);
  const limits=Object.fromEntries(checkpoints.map(n=>[n,{}]));
  const first=Object.fromEntries([...tracked,'anyRed','anyTrinity','trinity','ordinaryRed','oldPool','allRed','allSummon',
    ...(rare.length?['anyNew','bothNew','anyAdded','allAdded']:[])].map(k=>[k,[]]));
  for(let i=0;i<N;i++){
    // No generated currency. Only repeat cleared 5-3 when earned jade runs out.
    const log=account(i,15), s=log.save;
    let runs=0;
    for(const n of checkpoints){
      while(log.paid+s.jade<n){
        const p=e.claimBattleVictory(s,finalBoss,'repeat-'+(++runs));
        assert.ok(!p.source&&!p.bonusPack&&!p.firstClear);
        log.giftGold+=p.gold;
      }
      if(goals.length)assert.equal(s.originProgress,Math.min(e.ORIGIN_LIMIT,giftProgress+log.paid/pack.costJade*pack.originStep));
      spendTo(log,tier,n);
      assert.equal(log.paid,n);
      if(goals.length)assert.equal(s.originProgress,Math.min(e.ORIGIN_LIMIT,giftProgress+n/pack.costJade*pack.originStep));
      assert.equal(s.jade,log.initialJade+runs*story.repeat.jade-n);
      add(limits[n],log);
    }
    // Continue incomplete accounts for individual P95s.
    // The fixed-budget checkpoints above remain unmodified. A null quantile
    // means this percentile was not reached by the recorded ceiling.
    const tail=goals.length?168000:fixed.at(-1);
    out.tailLimit=tail;
    while(log.paid+pack.costJade<=tail&&!pool.every(id=>s.roster[id])){
      if(s.jade<pack.costJade){
        const p=e.claimBattleVictory(s,finalBoss,'repeat-'+(++runs));
        assert.ok(p.jade>=pack.costJade&&!p.source&&!p.bonusPack&&!p.firstClear);
        log.giftGold+=p.gold;
      }
      open(log,tier);
    }
    assert.equal(s.jade,log.initialJade+runs*story.repeat.jade-log.paid);
    assert.equal(s.gold,log.giftGold+log.growth);
    function all(k,ids,op=Math.max){
      const cost=op(...ids.map(id=>log.first[id]??Infinity));
      if(Number.isFinite(cost))first[k].push(cost);
    }
    for(const id of tracked)all(id,[id]);
    all('anyRed',red,Math.min);
    all('anyTrinity',leaders,Math.min);
    all('trinity',leaders);
    all('allRed',red);
    all('ordinaryRed',ordinaryRed);
    all('oldPool',stillNeeded(oldPool));
    all('allSummon',stillNeeded(pool));
    if(rare.length){all('anyNew',rare,Math.min);all('bothNew',rare)}
    if(added.length){all('anyAdded',added,Math.min);all('allAdded',added)}
  }
  for(const n of checkpoints)checkpoint(tier+'-'+n,limits[n]);
  for(const [id,m] of Object.entries(milestones)){
    const state=out.scenarios[tier+'-'+m.cost].byId[id];
    assert.equal(out.scenarios[tier+'-'+m.cost].draws,m.draws);
    assert.equal(state.ownsPct,100);
    Object.assign(m,{early:state.naturalOwners,observedPct:rate(state.naturalOwners,N),forced:state.forced});
  }
  out.firstAcquisition[tier]=Object.fromEntries(Object.entries(first).map(([id,v])=>[id,{n:v.length,pct:rate(v.length,N),...stats(v,N)}]));
}
for(const tier of tiers)comparison(tier);
writeFileSync(file,JSON.stringify(out,null,2)+'\n',{flag:'wx'});
