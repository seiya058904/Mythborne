// Offline V7.1 formation experiments. Run each mode once per unique directory.
// node scripts/v71_lineups.mjs search|frontier|limited|ratings|replica|final|verify|challenge|summary [directory]
import { build } from 'esbuild';
import { buildSave, mulberry32, REPO_ROOT, resolveStage } from './v61_sim/helpers.mjs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { relative } from 'node:path';
import assert from 'node:assert/strict';

const [mode, dir='output/v71/lineups'] = process.argv.slice(2);
const save = (key, data) => writeFileSync(`${dir}/${key}.json`, JSON.stringify(data), {flag:'wx'});
const load = key => JSON.parse(readFileSync(`${dir}/${key}.json`, 'utf8'));
const baseline=process.env.MYTH_LINEUP_BASE||'ce0fc93';
const v72=baseline==='ea3c0ab';
const calibrated=process.env.MYTH_CALIBRATED==='721';
async function compile(ref='', filter=/[\\/]src[\\/].*\.ts$/) {
  const plugins = ref ? [{name:'historical',setup(b) {
    b.onLoad({filter},({path}) => ({
      loader:'ts',contents:execFileSync('git',['show',ref+':'+relative(REPO_ROOT,path).replaceAll('\\','/')],{encoding:'utf8'}),
    }));
  }}] : [];
  const contents = ['scripts/v61_sim/engine_exports',...(ref==='92a9496'?[]:['src/data/recommendedLineups','src/data/fieldNotes'])]
    .map(path=>"export * from './"+path+"';").join('\n');
  const { outputFiles }=await build({stdin:{contents,resolveDir:REPO_ROOT},
    write:false, bundle:true, platform:'node', format:'esm',plugins});
  return 'data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64');
}
function full(engine,t={},heroLevel=50) {
  return buildSave(engine,{formation:[],treasures:[],scrolls:[],...t,heroLevel,
    treasureLevel:Math.floor(heroLevel/2.5),awakenedMode:heroLevel===50?'all':'none'});
}
const items = engine => ({formation:engine.PLAYABLE_DEITY_IDS,treasures:engine.ALL_TREASURE_IDS,scrolls:engine.ALL_SCROLL_IDS});
const pick = (rng,pool) => pool[Math.floor(rng()*pool.length)];
function sample(rng,pool,n) {
  const candidates = pool.slice();
  assert(n<=pool.length);
  return Array.from({length:n},()=>candidates.splice(Math.floor(rng()*candidates.length),1)[0]);
}
const sum=a=>a.reduce((v,x)=>v+x,0);
const mean=a=>sum(a)/a.length;
const wins = ({runs}) => sum(runs.map(x=>x[0]));
const score = ({runs}) => mean(runs.map(([w,hp,r])=>w+.00023*hp-.001*r*w));
const team = ({formation,treasures,scrolls}) => ({formation,treasures,scrolls});
const extract = ({formation,equippedTreasures:treasures,deckScrolls:scrolls})=>({formation,treasures,scrolls});
function battle(e,s,[floor,seed]) {
  const {winner,rounds,state}=e.simulateFullBattle(resolveStage(e,floor),s,seed,'tactical');
  assert(state.phase==='finished'&&state.winner);
  const hp=team=>mean(state.units.filter(u=>u.team===team).map(u=>u.alive?u.hp/u.maxHp:0));
  return [Number(winner==='player'),Math.round(1000*(hp('player')-hp('enemy'))),rounds];
}
async function play(bundle, jobs) {
  const start=performance.now();
  const n=Math.min(v72?10:4,Number(process.env.MYTH_WORKERS??4),jobs.length);
  const queue=jobs.flatMap(({matches,...job},i)=>Array.from({length:Math.ceil(matches.length/4)},(_,b)=>
    ({...job,i,b,matches:matches.slice(b*4,b*4+4)})));
  const records=jobs.map(j=>({...j,runs:[]}));
  await Promise.all(Array.from({length:n},()=>new Promise((resolve,reject)=>{
    const w=new Worker(new URL(import.meta.url),{workerData:bundle});
    const next=()=>w.postMessage(queue.pop()??null);
    w.on('message',({i,b,runs})=>{
      records[i].runs[b]=runs;
      next();
    }).on('error',reject).on('exit',code=>code?reject(Error('worker '+code)):resolve());
    next();
  })));
  for (const row of records) {
    row.runs=row.runs.flat();
    assert.equal(row.matches.length,row.runs.length);
  }
  console.log(sum(records.map(r=>r.runs.length)),'games',Math.round((performance.now()-start)/1000),'s');
  return records;
}

// Use the frozen previous engine for discovery. Current automatic play and
// rules are evaluated only after the short list has been chosen.
async function search() {
  const bundle=await compile(baseline),e=await import(bundle);
  const all=items(e),rng=mulberry32(7599601);
  const references=e.FIELD_NOTES.map(team), candidates=references.slice();
  // Single-slot replacements cover every item, including members outside the old pool.
  for(const [kind,ids] of Object.entries(all))for(const id of ids) {
    const base=references.find(t=>!t[kind].includes(id));
    if(!base)continue;
    const t=structuredClone(base);
    t[kind][Math.floor(rng()*t[kind].length)]=id;
    candidates.push(t);
  }
  const draw=(pool,avoid)=>pick(rng,pool.filter(id=>!avoid.includes(id)));
  const keys=Object.keys(all);
  const mutate=(base,steps)=>{
    const t=structuredClone(base);
    for(let i=0;i<steps;i++) {
      const k=pick(rng,[...keys,'position']);
      if(k==='position') {
        const [a,b]=sample(rng,[0,1,2,3,4,5],2);
        [t.formation[a],t.formation[b]]=[t.formation[b],t.formation[a]];
      }else t[k][Math.floor(rng()*t[k].length)]=draw(all[k],t[k]);
    }
    return t;
  };
  for(let n=0;n<48;n++){
    // Random rosters and priority draws share no required hero or piece of gear.
    const t={};
    for(const [kind,ids] of Object.entries(all)){
      const shortlist=[...new Set(references.flatMap(t=>t[kind]))];
      const size=kind==='formation'?6:4;
      const arr=sample(rng,shortlist,n<16?0:size-1);
      while(arr.length<size)arr.push(draw(ids,arr));
      t[kind]=sample(rng,arr,size);
    }
    candidates.push(t);
  }
  const distinct=(teams,max,perSet)=>{
    const picked=[],sets=new Map(),seen=new Set();
    for (const t of teams){
      const key=t.formation.slice().sort().join(),code=JSON.stringify(t);
      if (seen.has(code)||(sets.get(key)??0)>=perSet)continue;
      seen.add(code);
      sets.set(key,(sets.get(key)??0)+1);
      picked.push(t);
      if(picked.length>=max)break;
    }
    return picked;
  };
  let parents=references;
  for(let i=0;i<4;i++) {
    const first=i===0;
    const extra=Array.from({length:220},(_,j)=>j%4===0&&!first?
      Object.fromEntries(keys.map(k=>[k,pick(rng,parents)[k]])):mutate(pick(rng,parents),j%3?1:2));
    const lineup=distinct([...(first?candidates:parents),...extra],[176,100,48,16][i],first?48:8);
    if(first)for(const k of keys)assert.deepEqual(new Set(lineup.flatMap(t=>t[k])),new Set(all[k]));
    const matches=Array.from({length:[8,12,18,48][i]},(_,n)=>[
      [182,220,246,260][i]+(n*29+i*13)%95,776000000+i*1000+n*13]);
    const result=await play(bundle,lineup.map(t=>({t,matches})));
    result.sort((a,b)=>score(b)-score(a));
    save('search'+i,result);
    parents=distinct(result.map(r=>r.t),[24,20,16,12][i],i===3?3:5);
    console.log(i, wins(result[0]),parents[0]);
  }
}

function blocks(rows) {
  return Object.values(Object.groupBy(rows,r=>[r.kind,r.level,r.b].join(':')));
}
function summarize(rows) {
  const result={};
  for(const [kind,group] of Object.entries(Object.groupBy(rows,r=>r.kind))) {
    const byCard={},correct=[0,0];
    let pairs=0;
    for (const block of blocks(group)) {
      const center=mean(block.map(wins));
      for (const a of block) {
        const c=byCard[a.id]??={delta:[],wins:0,battles:0};
        c.delta.push((wins(a)-center)/a.runs.length);
        c.wins+=wins(a);
        c.battles+=a.runs.length;
        for (const b of block)if(wins(a)>wins(b)) {
          pairs++;
          a.power.forEach((v,i)=>correct[i]+=(Math.sign(v-b.power[i])+1)*.5);
        }
      }
    }
    const ranked=Object.entries(byCard).map(([id,{delta,...r}])=>({id,...r,lift:mean(delta)})).sort((a,b)=>b.lift-a.lift);
    result[kind]={battles:sum(group.map(r=>r.runs.length)),pairs,accuracy:correct.map(x=>x/pairs),ranked};
  }
  return result;
}
function price(rows,e,base) {
  return rows.map(r=>{
    const power=[base,e].map(m=>m.formationPower(full(m,r.t,r.level)).total);
    if(v72 && !calibrated && (r.level!==50 || !r.t.formation.includes('laojun')))assert.equal(power[1],power[0]);
    return {...r,power};
  });
}
async function lab() {
  const active=await import(await compile()),base=await import(await compile(baseline));
  const pooled=[];
  for(const dataset of ['rating','holdout']){
    const raw=JSON.parse(readFileSync('output/phase2/'+dataset+'.json','utf8'));
    const rows=price(raw.map(r=>({...r,runs:r.runs.at(-1)})),active,base);
    pooled.push(...rows.map(r=>({...r,b:dataset+r.b})));
    const result=summarize(rows);
    for(const [kind,r]of Object.entries(result)) {
      console.log(dataset,kind,r.accuracy);
      if(dataset==='rating') console.log(r.ranked.map(x=>x.id+' '+(100*x.lift).toFixed(1)).join(' / '));
    }
  }
  for(const [kind,r] of Object.entries(summarize(pooled)))
    console.log(kind,r.ranked.map(x=>x.id+':'+Math.round(100*x.lift)).join(', '));
  for (const m of [base,active])for(const floor of [10,125,310]){
    const s=full(m),st=m.buildEndlessStage(floor);
    for(const mode of ['best_owned','stage_counter']){
      const t=extract(m.recommendLineups(s,st,mode)[0].playable);
      console.log(floor,mode,t.formation.join(),t.treasures.join(),t.scrolls.join());
    }
  }
}
async function frontier() {
  const bundle=await compile(baseline),e=await import(bundle),pool=items(e);
  const leader=load('search3')[0].t;
  // Sweep one contested seat on a trained finalist, with the other 13 slots fixed.
  const matches=Array.from({length:16},(_,n)=>[269+n*5,779120000+113*n]);
  const jobs=[];
  for(const [kind,b] of [['formation',1],['treasures',0],['scrolls',1]]){
    const t=structuredClone(leader);
    t[kind][b]=null;
    for(const id of pool[kind].filter(id=>!t[kind].includes(id))){
      const next={...t,[kind]:t[kind].map(x=>x??id)};
      jobs.push({kind,b,id,matches,t:next});
    }
  }
  const result=await play(bundle,jobs);
  save('frontier',result);
  for(const [kind,r] of Object.entries(Object.groupBy(result,r=>r.kind)))
    console.log(kind,r.sort((a,b)=>wins(b)-wins(a)).map(x=>x.id+':'+wins(x)).join(' '));
}
async function limited() {
  const bundle=await compile(baseline),e=await import(bundle),rng=mulberry32(7710022);
  // Separate search without either late-game guaranteed recruit. Use two
  // different old finalists for the supporting cards and no immutable hero.
  const pool=e.PLAYABLE_DEITY_IDS.filter(id=>!['hongjun','luohou'].includes(id));
  const core=['yuanshi','laojun','tongtian','nuwa','pangu','tieshan','yuhuang','xifang','hong_haier','fuxi','donghuang'];
  let parents=[];
  for(const id of pool){
    const t=structuredClone(pick(rng,[e.FIELD_NOTES[0],e.FIELD_NOTES[1]]));
    const front=sample(rng,['nuwa','pangu','tieshan','laojun','donghuang'].filter(x=>x!==id),2);
    const shortlist=['laojun','nuwa','yuanshi','tongtian','pangu','hong_haier','yuhuang','tieshan','xifang'];
    const rest=shortlist.filter(x=>x!==id&&!front.includes(x));
    t.formation=[...front,id,...rest.slice(0,3)];
    parents.push(team(t));
  }
  parents.push(...Array.from({length:18},()=>({...team(pick(rng,e.FIELD_NOTES)),formation:sample(rng,core,6)})));
  for(let i=0;i<2;i++){
    const matches=Array.from({length:i?20:10},(_,n)=>[151+i*26+(n*27)%80,774550000+i*1000+n*23]);
    const rows=await play(bundle,parents.map(t=>({t,matches})));
    rows.sort((a,b)=>score(b)-score(a));
    save('limited'+i,rows);
    console.log('no ancestors',i,wins(rows[0]),rows[0].t);
    if(i===0)parents=rows.slice(0,6).flatMap(({t})=>[
      t,{...t,formation:sample(rng,t.formation,6)},
      {...t,treasures:['kaiti_axe','chaos_bell','hongmeng_ruler','jade_disc_fate']},
      {...t,scrolls:['art_divine_focus','art_battle_drum','array_jiuqu','art_shift_formation']},
      {...t,formation:[...t.formation.slice(0,5),pick(rng,core.filter(x=>!t.formation.includes(x)))]},
    ]);
  }
}

const modes=['best_owned','stage_counter'];
function profiles(e,pilot,challenge) {
  const rng=mulberry32(Number(process.env.MYTH_ADVICE_SEED)||(challenge?790118:pilot?744321:733115));
  const pickMap=(map,n)=>Object.fromEntries(sample(rng,Object.entries(map),n));
  const groups=[];
  for(let i=0;i<12;i++) {
    const level=i<8?50:i<10?25:i===10?9:16;
    const s=full(e,{},level);
    if(i===1){delete s.roster.hongjun;delete s.roster.luohou;}
    if(i>=2){
      s.roster=pickMap(s.roster,i<8?8+i*3:i<10?12:9);
      s.treasures=pickMap(s.treasures,i<8?5+2*i:i<10?9:5);
      s.unlockedScrolls=sample(rng,s.unlockedScrolls,i<8?4+2*i:i<10?11:6);
      if(i===3||i===5||i===7) {
        const bench=full(e,{},25);
        for(const k of sample(rng,Object.keys(s.roster),7))s.roster[k]=bench.roster[k];
        for(const k of sample(rng,Object.keys(s.treasures),4))s.treasures[k]=bench.treasures[k];
      }
    }
    const floors=i===0?[191,225,266,301,337,359]:i===1?[123,169,194,218,252,273]:
      i<8?[77+i,106+i,131+i,164+i,186+i,219+i]:i<10?(pilot?[1,5,9,13,18,23]:[16,24,32,40,48,56]):
      i===10?['1-3','2-1','2-2','2-3','3-1','3-2']:['3-2','3-3','4-1','4-2','4-3','5-1'];
    const unseen=i===0?[207,254,294,319,352,389]:i===1?[117,152,189,232,249,281]:
      i<8?[59+i,97+i,128+i,151+i,185+i,214+i]:i<10?[11,21,37,48,55,61]:
      i===10?['2-2','2-3','3-2','3-3','4-1','4-2']:['3-3','4-1','4-2','4-3','5-2','5-3'];
    groups.push({s,floors:challenge?unseen:pilot?floors.filter((_,j)=>j%2):floors});
  }
  return groups;
}
function adviceStats(rows){
  const out={};
  for(const mode of modes) {
    const filtered=rows.filter(r=>r.mode===mode);
    let d=0,up=0,down=0;
    const byProfile=Array.from({length:12},()=>[0,0]);
    for(let i=0;i<filtered.length;i+=2) {
      const a=filtered[i],b=filtered[i+1];
      assert(a.variant===0&&b.variant===1&&a.profile===b.profile&&a.floor===b.floor);
      assert.deepEqual(a.matches,b.matches);
      byProfile[a.profile][0]+=wins(a);
      byProfile[a.profile][1]+=wins(b);
      for(const [j,[x]] of a.runs.entries()) {
        const diff=b.runs[j][0]-x;
        up+=Number(diff>0);
        down+=Number(diff<0);
        d++;
      }
    }
    out[mode]={battles:d,old:sum(byProfile.map(r=>r[0])),current:sum(byProfile.map(r=>r[1])),up,down,byProfile};
  }
  return out;
}
function speed(engines){
  const result={};
  const s=full(engines[0]), stage=engines[0].buildEndlessStage(157);
  for(const mode of [...modes,'meta_top']){
    const pairs=[[],[]];
    for(let i=0;i<120;i++)for(const k of [i%2,1-i%2]){
      const start=performance.now();
      engines[k].recommendLineups(s,stage,mode);
      if(i>=20)pairs[k].push(performance.now()-start);
    }
    result[mode]=pairs.map(times=>{
      times.sort((a,b)=>a-b);
      return {p50:times[49],p95:times[94],max:times.at(-1)};
    });
  }
  return result;
}
// Different recommendation methods often return the exact same loadout.
// Reuse only identical input saves and identical floor/seed schedules.
async function replayAdvice(bundle,jobs){
  const unique=new Map();
  const keys=jobs.map(({s,matches})=>{
    const key=JSON.stringify([s,matches]);
    if(!unique.has(key))unique.set(key,unique.size);
    return key;
  });
  const distinct=await play(bundle,[...unique.keys()].map(key=>{
    const [s,matches]=JSON.parse(key);
    return {s,matches};
  }));
  return jobs.map((job,i)=>({...job,runs:distinct[unique.get(keys[i])].runs}));
}
async function advice(pilot,challenge) {
  const eBundle=await compile(),base=await compile(baseline);
  const e=await import(eBundle),engines=[await import(base),e];
  const jobs=[];
  for(const [profile,{s,floors}] of profiles(e,pilot,challenge).entries())for(const [idx,floor]of floors.entries()) {
    const st=resolveStage(e,floor);
    const seed=(Number(process.env.MYTH_ADVICE_SEED)*1000||(challenge?792000000:pilot?757000000:761000000))+profile*1000+idx*10;
    const matches=Array.from({length:pilot?4:8},(_,j)=>[floor,seed+j]);
    for(const mode of modes)for(const [variant,m] of engines.entries()){
      const before=structuredClone(s);
      const rec=m.recommendLineups(s,st,mode)[0];
      assert.deepEqual(s,before);
      const t=extract(rec.playable);
      for(const [k,pool]of Object.entries({formation:Object.keys(s.roster),treasures:Object.keys(s.treasures),scrolls:s.unlockedScrolls})){
        assert.equal(new Set(t[k]).size,t[k].length);
        assert(t[k].every(x=>pool.includes(x)));
      }
      jobs.push({s:{...s,...rec.playable},profile,floor,mode,variant,matches});
    }
  }
  const timing=speed(engines);
  console.log('ms',timing);
  const rows=await replayAdvice(pilot?base:eBundle,jobs);
  const result=adviceStats(rows);
  console.log(JSON.stringify(result));
  save(challenge?'challenge':pilot?'pilot':'advice',{result,timing,rows,seed:process.env.MYTH_ADVICE_SEED});
}
// In addition to the recommendation-only contrast, replay V7.1 recommendations
// with their original combat rules. Both use the exact same stored matches.
async function versions(){
  const base=await compile(baseline);
  const runs=['advice','challenge'].flatMap(k=>load(k).rows);
  const old=await replayAdvice(base,runs.filter(r=>r.variant===0));
  const pairs=old.flatMap((r,i)=>[r,runs[i*2+1]]);
  const result=adviceStats(pairs);
  console.log(JSON.stringify(result));
  save('versions',{old,result});
}
async function ratings(replica) {
  const bundle=await compile(),e=await import(bundle),base=await import(await compile(baseline));
  const origin=v72?base:await import(await compile('92a9496'));
  let audited=0;
  for(let level=1;level<=50;level++)for(const o of Object.values(full(e,{},level).roster))for(const awakened of [true,false]){
    const x={...o,awakened};
    const expected=origin.assess(x);
    if(calibrated){
      assert(v72);
      const actual=e.assess(x);
      const rate=({luohou:4,laojun:7,nuwa:7,tieshan:8,jiang_ziya:8,shen_gongbao:5,sha_wujing:5,yunxiao:4,guanyin:3})[x.id]??0;
      const prior=actual.total/(1+rate/100);
      assert.equal(actual.tactic,expected.tactic);
      assert.equal(sum(Object.values(actual.profile)),actual.total);
      if(x.id==='laojun' && awakened){
        assert(prior>expected.total && prior<expected.total*1.05);
        if(level===50)assert.equal(actual.total,91025);
      }else assert.equal(actual.total,expected.total+Math.round(expected.total*rate/100));
    }else if(v72 && x.id==='laojun' && awakened){
      const actual=e.assess(x);
      const extra=actual.total-expected.total;
      assert(extra>0 && extra<expected.total*.05);
      assert.equal(actual.tactic,expected.tactic);
      assert.equal(actual.body,expected.body+extra);
      if(level===50)assert.equal(actual.total,85070);
    }else{
      assert.deepEqual(e.assess(x),expected);
    }
    audited++;
  }
  const jobs=[],rng=mulberry32(replica?879413:761130),pool=items(e);
  for(const level of [25,50])for(const [kind,ids] of Object.entries(pool)) {
    const size=kind==='formation'?6:4;
    for(let b=0;b<size;b++) {
      const t={formation:sample(rng,pool.formation,6),treasures:sample(rng,pool.treasures,4),scrolls:sample(rng,pool.scrolls,4)};
      const seed=(replica?782000000:744000000)+jobs.length*100;
      // Locate the transition on the old engine before substituting anyone.
      let lo=1,hi=level===50?220:60;
      const old=full(base,t,level);
      for(let i=0;i<6;i++){
        const mid=Math.floor((lo+hi)/2);
        if(battle(base,old,[mid,seed+i])[0])lo=mid;
        else hi=mid;
      }
      const matches=[.74,.9,1.08,1.3].flatMap((x,i)=>[0,1].map(j=>[Math.max(1,Math.round(lo*x)),seed+12+i*2+j]));
      t[kind][b]=null;
      for(const id of ids.filter(x=>!t[kind].includes(x))){
        const next={...t,[kind]:t[kind].map(x=>x??id)};
        jobs.push({kind,level,b,id,matches,t:next});
      }
    }
  }
  const rows=price(await play(bundle,jobs),e,base);
  save(replica?'replica':'ratings',{audited,rows});
  for (const [k,v] of Object.entries(summarize(rows)))console.log(k,v.accuracy,v.ranked.slice(0,5));
}

// Keep the four signatures intact. Screen formation, treasure and scroll
// variants before evaluating the winners on the separate public course.
async function refine() {
  const bundle=await compile(),base=await import(await compile(baseline));
  const original=base.FIELD_NOTES.map(team);
  const relics=[...original.map(t=>t.treasures),['kaiti_axe','hongmeng_ruler','jade_disc_fate','chaos_bell'],
    ['zi_jin_gourd','chaos_green_lotus','jade_disc_fate','chaos_bell']];
  const candidates=[];
  for(const [i,note] of base.FIELD_NOTES.entries()){
    const unique=new Set();
    const variants=[note.formation];
    for(let a=0;a<6;a++)for(let b=a+1;b<6;b++){
      const f=note.formation.slice();
      [f[a],f[b]]=[f[b],f[a]];
      if(i===0 && f.indexOf('luohou')!==3+f.indexOf('donghuang'))continue;
      if(i===1 && f.indexOf('nuwa')!==3+f.indexOf('pangu'))continue;
      variants.push(f);
    }
    for(const formation of variants)for(const treasures of relics)for(const {scrolls} of original){
      const t={formation,treasures,scrolls};
      const key=JSON.stringify(t);
      if(unique.has(key))continue;
      unique.add(key);
      candidates.push({id:note.id,t});
    }
  }
  let pool=candidates;
  for(const [round,n] of [7,24,56].entries()){
    const matches=Array.from({length:n},(_,i)=>[224+(i*39+round*11)%133,782920000+round*10000+i*211]);
    const trials=await play(bundle,pool.map(x=>({...x,matches})));
    save('screen'+round,trials);
    pool=Object.values(Object.groupBy(trials,t=>t.id)).flatMap(group=>
      group.sort((a,b)=>score(b)-score(a)).slice(0,[8,3,1][round]).map(({t,id})=>({t,id})));
  }
  save('chosen',pool);
}
async function final() {
  const bundle=await compile(),base=await import(await compile(baseline));
  const search=v72?[]:load('search3');
  const contested=v72?[]:load('frontier').filter(r=>r.kind==='formation').sort((a,b)=>wins(b)-wins(a));
  const teams=v72?(mode==='rerate'?load('chosen'):base.FIELD_NOTES.map(r=>({id:r.id,t:team(r),prior:true}))):[
    ...base.FIELD_NOTES.map(r=>({id:r.id,t:team(r),prior:true})),
    {id:'wind',t:search[0].t},
    {id:'cover',t:search[1].t},
    {id:'bell',t:contested[0].t},
    {id:'limited',t:load('limited1')[0].t},
  ];
  const matches=[
    ...Array.from({length:120},(_,i)=>[181+i%60+20*Math.floor(i/60),743120000+i*233]),
    ...Array.from({length:150},(_,i)=>[261+i,743420000+i*17]),
  ];
  const rows=await play(bundle,teams.map(x=>({...x,matches})));
  save(mode==='rerate'?'rerated':'final',rows);
  for(const r of rows)console.log(r.id,wins(r),tour(r),wins(r)-tour(r));
}
const tour=r=>wins({runs:r.runs.slice(0,120)});
function selections(e) {
  const rows=v72?load('rerated').map((r,i)=>{
    const old=load('final')[i];
    assert.equal(old.id,r.id);
    return wins(r)>wins(old)?r:old;
  }):load('final');
  const selected=e.recommendLineups(full(e),e.buildEndlessStage(310),'meta_top')
    .filter(rec=>rec.id.startsWith('meta_peak_')).map((rec,i)=>{
      assert.deepEqual(rec.playable,rec.ideal);
      const t=extract(rec.playable),note=e.FIELD_NOTES[i];
      const r=rows.find(x=>JSON.stringify(x.t)===JSON.stringify(t));
      assert(r,rec.id);
      assert.equal(note.tour,tour(r),rec.id);
      assert.equal(note.summit,wins(r)-tour(r),rec.id);
      assert.equal(note.name,rec.title);
      return {id:r.id,t,name:rec.title};
    });
  assert.equal(selected.length,e.FIELD_NOTES.length);
  assert.equal(new Set(selected.map(r=>r.id)).size,selected.length);
  return selected;
}
// Each release plays its published teams. All use the same unseen seeds,
// including 32 consecutive floors with a fresh battle at each floor.
async function climb(){
  const bundle=await compile(process.env.MYTH_CLIMB_REF),e=await import(bundle);
  const matches=Array.from({length:128},(_,i)=>[i<96?181+(i*43)%230:261+i-96,(Number(process.env.MYTH_CLIMB_SEED)||1721560000)+i*233]);
  const rows=await play(bundle,e.FIELD_NOTES.map(note=>({id:note.id,t:team(note),matches})));
  save('climb',rows);
  for(const r of rows)console.log(r.id,wins({runs:r.runs.slice(0,96)}),wins({runs:r.runs.slice(96)}),
    'first loss',r.matches.slice(96).find((_,i)=>!r.runs[i+96][0])?.[0]??'none');
}
async function verify(){
  const bundle=await compile(),e=await import(bundle);
  const selected=selections(e);
  const matches=Array.from({length:96},(_,i)=>[181+(i*37)%230,754121000+i*277]);
  const previous=load('final').filter(x=>x.prior).sort((a,b)=>wins(b)-wins(a))[0];
  if(v72)selected.push(...load('final').map(({id,t})=>({id:'prior_'+id,t})));
  else if(!selected.some(x=>x.id===previous.id))selected.push({id:previous.id,t:previous.t,name:v72?'V7.1':'V7.0'});
  const rows=await play(bundle,selected.map(x=>({...x,matches})));
  save('verify',rows);
  for(const r of rows)console.log(r.id,wins(r));
}
async function summary() {
  const e=await import(await compile()),picks=selections(e);
  const counts=name=>sum(load(name).map(r=>r.runs.length));
  const search=v72?[]:['search0','search1','search2','search3','frontier','limited0','limited1'];
  const {rows,audited}=load('ratings'),replica=load('replica').rows;
  const name=id=>(e.DEITIES[id]??e.TREASURES[id]??e.SECRET_SCROLLS[id]).name;
  const names=t=>Object.fromEntries(Object.entries(t).map(([k,v])=>[k,v.map(name)]));
  const checks=load('verify'),prior=(await import(await compile(baseline))).FIELD_NOTES;
  const lineups=load(v72?'rerated':'final').map((candidate,i)=>{
    const old=load('final')[i];
    const row=v72 && wins(old)>=wins(candidate)?old:candidate;
    const pick=picks.find(x=>x.id===row.id),verify=checks.find(r=>r.id===row.id);
    return {id:row.id,name:pick?.name??prior.find(p=>p.id===row.id)?.name??row.id,
      previous:!!row.prior,selected:!!pick,tour:tour(row),summit:wins(row)-tour(row),wins:wins(row),
      held:verify?wins(verify):null,loadout:names(row.t)};
  }).sort((a,b)=>b.wins-a.wins);
  const {result,timing}=load('challenge');
  const rating=summarize([...rows,...replica.map(r=>({...r,b:r.b+6}))]);
  const ratingRounds=[rows,replica].map(r=>Object.fromEntries(
    Object.entries(summarize(r)).map(([key,{accuracy,pairs,battles}])=>[key,{accuracy,pairs,battles}])));
  for(const r of Object.values(rating)) for(const x of r.ranked)x.name=name(x.id);
  const data={baseline,audited,search:Object.fromEntries(search.map(k=>[k,counts(k)])),coverage:[32,24,18],
    rating,ratingRounds,advice:result,adviceMs:timing,final:lineups,heldBattles:counts('verify'),heldPerTeam:96};
  save('summary',data);
  console.log(data);
}

if (isMainThread) {
  mkdirSync(dir,{recursive:true});
  if(mode==='peak721') {
    const {study}=await import('./v721_peak.mjs');
    await study({compile,items,team,full,play,save,load,wins,score,sample,mulberry32,dir});
  }
  else if(mode==='search')await search();
  else if(mode==='frontier')await frontier();
  else if(mode==='limited')await limited();
  else if(['pilot','advice','challenge'].includes(mode))await advice(mode==='pilot',mode==='challenge');
  else if(mode==='versions')await versions();
  else if(mode==='lab')await lab();
  else if(mode==='ratings'||mode==='replica')await ratings(mode==='replica');
  else if(mode==='refine')await refine();
  else if(mode==='final'||mode==='rerate')await final();
  else if(mode==='lifts') {
    for(const [key,r] of Object.entries(summarize([...load('ratings').rows,...load('replica').rows.map(x=>({...x,b:x.b+6}))]))){
      console.log(key,r.accuracy,r.ranked.map(x=>x.id+':'+Math.round(100*x.lift)).join(', '));
    }
  }
  else if(mode==='climb')await climb();
  else if(mode==='verify')await verify();
  else if(mode==='summary')await summary();
  else throw Error(mode);
} else {
  const engine=await import(workerData);
  parentPort.on('message',j=>{
    if(!j)return parentPort.close();
    const s=j.s??full(engine,j.t,j.level);
    const runs=j.matches.map(m=>{
      try{return battle(engine,s,m);}
      catch(err){
        if(!j.peakStudy||!/^Unresolved simulation .* at round 1001$/.test(err.message))throw err;
        console.warn('Unresolved',JSON.stringify({t:j.t,match:m}));
        return [0,0,1001];
      }
    });
    parentPort.postMessage({i:j.i,b:j.b,runs});
  });
}
