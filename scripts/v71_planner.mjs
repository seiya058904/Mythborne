// node scripts/v71_planner.mjs pilot 300 pilot
// node scripts/v71_planner.mjs holdout 3000 summary
// node scripts/v71_planner.mjs profile 180 speed
// Same engine, progress, opponent and starting seed per pair. 'profile' toggles
// the helpers alone, and compares decisions, not just the eventual winner.
import { build, version } from 'esbuild';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { relative, resolve } from 'node:path';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import assert from 'node:assert/strict';
import { REPO_ROOT, buildSave, resolveStage, mulberry32 } from './v61_sim/helpers.mjs';

const revision = process.env.MYTH_PLANNER_BASE || 'ce0fc93';
const engineRevision = process.env.MYTH_PLANNER_ENGINE;
const planner = 'src/engine/autoPlanner.ts', helper = 'src/engine/battleSummaryHelpers.ts';
const output = resolve(REPO_ROOT, process.env.MYTH_PLANNER_DIR || 'output/v71/planner');
const hash = s => createHash('sha256').update(s).digest('hex');
const files = new Map();
async function bundle(previous, mode) {
  const sources = {};
  const result = await build({
    stdin: {resolveDir: REPO_ROOT, contents:
      'export * from "./scripts/v61_sim/engine_exports"; export {tuckCard} from "./src/engine/battleEngine"; export {FIELD_NOTES} from "./src/data/fieldNotes";'},
    write: false, platform: 'node', bundle: true, format: 'esm',
    plugins: [{name:'snapshot', setup(b) {
      b.onLoad({filter: /\.ts$/}, ({path}) => {
        const key = relative(REPO_ROOT, path).replaceAll('\\','/');
        // Revisit an earlier release on its own combat rules. Keep the
        // opposing teams and the sampling frame identical on both sides.
        const rev = key === 'src/data/fieldNotes.ts' ? process.env.MYTH_PLANNER_TEAMS || revision :
          key === helper || key === planner ? (previous && (key === helper || mode !== 'profile') ? revision : undefined) :
          key.startsWith('src/') ? engineRevision : undefined;
        const id = (rev || 'current') + ':' + key;
        if (!files.has(id)) files.set(id, rev ? execFileSync('git', ['show', id], {cwd:REPO_ROOT}) : readFileSync(path));
        sources[key] = hash(files.get(id));
        return {contents: files.get(id), loader:'ts'};
      });
    }}],
  });
  return {url:'data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'), sources};
}

function fixtures(e, n, mode) {
  const rng = mulberry32(Number(process.env.MYTH_PLANNER_SEED) || (mode === 'pilot' ? 711314 : mode === 'profile' ? 711538 : 711956));
  function pick(list, size = 1) {
    const pool = [...list];
    return Array.from({length:size}, () => pool.splice(Math.floor(rng()*pool.length),1)[0]);
  }
  return Array.from({length:n}, (_, id) => {
    const band = ['story','growing','mid','late','summit','relay'][id%6];
    // Include short-handed story teams and move the Lv25 band beyond the
    // mostly automatic wins observed on floors 1–18 in the pilot.
    const [stage, lv] = band === 'story' ? pick([['2-3',4],['3-3',8],['4-3',11],['5-3',16]])[0] :
      band === 'growing' ? [mode==='pilot' ? 1 + Math.floor(18*rng()) : 19 + Math.floor(30*rng()), 25] :
      band === 'summit' ? [240 + Math.floor(130*rng()),50] :
      [({mid:48,late:77,relay:62})[band] + Math.floor(39*rng()),50];
    const front = id => ['tank','warrior'].includes(e.DEITIES[id].role);
    const formation = pick(e.PLAYABLE_DEITY_IDS, band === 'story' ? (mode==='pilot' ? 5 : 4) : 6)
      .sort((a,b) => +front(b) - +front(a));
    const treasures = pick(e.ALL_TREASURE_IDS, band === 'story' ? 3 : 4);
    const scrolls = pick(e.ALL_SCROLL_IDS, 4);
    const lineup = band === 'summit' ? pick(e.FIELD_NOTES)[0] : {formation, treasures, scrolls};
    if (band === 'relay') {
      // Maximise opportunities to join repeatable spells to a treasure.
      if (!formation.includes('laojun')) formation[5] = 'laojun';
      scrolls.splice(0,4,'art_divine_focus','art_shift_formation',
        ...pick(e.ALL_SCROLL_IDS.filter(x=> !['art_divine_focus','art_shift_formation'].includes(x)),2));
    }
    const spec = {formation:lineup.formation, treasures:lineup.treasures, scrolls:lineup.scrolls,
      heroLevel:lv, treasureLevel:Math.max(1,Math.floor(lv*.4)), awakenedMode:lv===50?'all':'none'};
    return {id, band, stage, spec, seed:Math.floor(rng()*1e9)};
  });
}

function run(e, task, perf, decisions, actions) {
  const {state} = e.createBattleState(resolveStage(e,task.stage),buildSave(e,task.spec),task.seed);
  let total = 0, tucks = 0, checks = 0, visits = 0;
  while (!state.winner) {
    assert(state.round <= e.SIMULATION_ROUND_GUARD);
    while (state.phase === 'player_planning' && state.cardsPlayedThisRound < 3) {
      const t = performance.now();
      const plan = e.planAutoTurn(state);
      const dt = performance.now() - t;
      checks++;
      total += dt;
      visits += plan.explored;
      assert(plan.explored <= 48);
      if (plan.explored) perf?.decision.push(dt);
      decisions?.push(plan);
      if (actions) {
        const card = state.hand.find(c=>c.uid===(plan.tuckUid ?? plan.sequence[0]));
        actions.push({round:state.round, spirit:state.spirit, type:plan.tuckUid?'exchange':card?'play':'end',
          card:card?.name, id:card?.sourceId});
      }
      if (plan.tuckUid) {
        assert(e.tuckCard(state,plan.tuckUid).ok);
        tucks++;
      } else if (plan.sequence.length) assert(e.playCard(state,plan.sequence[0]).ok);
      else break;
    }
    if (!state.winner) e.executeArenaRound(state);
  }
  perf?.game.push(total);
  return {win:+(state.winner==='player'), rounds:state.round, cards:state.totalCardsPlayed, tucks, checks, visits};
}

const average = xs => xs.reduce((s,x)=>s+x,0)/xs.length;
const round = x => Math.round(x*10000)/10000;
function timing(xs) {
  xs.sort((a,b)=>a-b);
  const p = q=>round(xs[Math.ceil(xs.length*q)-1]);
  return {n:xs.length, mean:round(average(xs)), p50:p(.5),p95:p(.95),p99:p(.99),max:p(1)};
}
function score(rows) {
  const n=rows.length, gained=rows.filter(({old:a,new:b})=>a.win<b.win).length,
    lost=rows.filter(({old:a,new:b})=>a.win>b.win).length;
  const delta = (gained-lost)/n, error = 1.96*Math.sqrt(((gained+lost)/n - delta**2)/(n-1));
  const out = {n,gained,lost,delta:round(delta),ci95:[round(delta-error),round(delta+error)]};
  for(const col of ['old','new']) {
    const sum = k => rows.reduce((s,r)=>s+r[col][k],0);
    out[col]={wins:sum('win'),checks:sum('checks'),visits:sum('visits'),rounds:round(sum('rounds')/n),
      cards:round(sum('cards')/n),tucks:round(sum('tucks')/n)};
  }
  return out;
}

if (isMainThread) {
  const [mode,size,tag] = process.argv.slice(2);
  assert(['pilot','holdout','profile'].includes(mode) && /^[1-9]\d*$/.test(size) &&
    Number(size)>=12 && /^[a-z0-9_-]+$/.test(tag ?? ''));
  const start = performance.now(), workers = mode==='profile' ? 1 : Number(process.env.MYTH_WORKERS || 3);
  const a = await bundle(true,mode), b=await bundle(false,mode);
  const jobs=fixtures(await import(a.url), Number(size), mode);
  const results=await Promise.all(Array.from({length:workers},(_,i)=>new Promise((done,fail)=>{
    new Worker(new URL(import.meta.url),{workerData:{mode,urls:[a.url,b.url],batch:jobs.filter(j=>j.id%workers===i)}})
      .on('message',done).on('error',fail).on('exit',c=>{if(c)fail(Error('worker '+c));});
  })));
  const rows=results.flatMap(r=>r.rows).sort((a,b)=>a.id-b.id);
  const groups={all:score(rows)};
  for(const band of new Set(rows.map(r=>r.band))) groups[band]=score(rows.filter(r=>r.band===band));
  const perf=Object.fromEntries(['old','new'].map((col,i)=>[col,Object.fromEntries(['game','decision'].map(k=>
    [k,timing(results.flatMap(r=>r.perf[i][k]))]))]));
  const summary={revision, engineRevision, mode, seedOverride:process.env.MYTH_PLANNER_SEED, teams:process.env.MYTH_PLANNER_TEAMS,
    workers, node:process.version, esbuild:version, groups, perf,
    seconds:round((performance.now()-start)/1000), sources:{old:a.sources,new:b.sources}};
  mkdirSync(output,{recursive:true});
  writeFileSync(resolve(output,tag+'-pairs.json'),JSON.stringify(rows),{flag:'wx'});
  writeFileSync(resolve(output,tag+'.json'),JSON.stringify(summary,null,2),{flag:'wx'});
  console.log(groups.all,perf,summary.seconds);
  for(const [name,{old:a,new:b,gained,lost}] of Object.entries(groups)) console.log(name,a.wins,b.wins,gained,lost);
} else {
  const {urls,batch,mode} = workerData;
  const engines=await Promise.all(urls.map(url=>import(url)));
  const perf=engines.map(()=>({decision:[],game:[]}));
  const rows=[];
  for(const task of batch.slice(0,12)) for(const e of engines) run(e,task);
  for(const task of batch) {
    const row={...task}, plans=mode==='profile' ? [[],[]] : [], actions=[[],[]];
    for(const i of (task.id%2 ? [1,0]:[0,1])) row[i?'new':'old']=run(engines[i],task,perf[i],plans[i],actions[i]);
    if(mode==='profile') {assert.deepEqual(plans[0],plans[1]);assert.deepEqual(row.old,row.new);}
    const index=actions[0].findIndex((step,i)=>step.type!==actions[1][i]?.type || step.id!==actions[1][i]?.id);
    if(index>=0) row.firstChange={index,old:actions[0][index],new:actions[1][index]};
    if (task.id<12) for(const [i,e] of engines.entries()) {
      const whole=e.simulateFullBattle(resolveStage(e,task.stage),buildSave(e,task.spec),task.seed);
      const played=i?row.new:row.old;
      assert.deepEqual([+(whole.winner==='player'),whole.rounds,whole.state.totalCardsPlayed],
        [played.win,played.rounds,played.cards]);
    }
    rows.push(row);
  }
  parentPort.postMessage({rows,perf});
}
