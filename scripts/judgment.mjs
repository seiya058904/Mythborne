// Offline study. STUDY=course node scripts/judgment.mjs judgment output/judgment
import { build } from 'esbuild';
import { buildSave, mulberry32, REPO_ROOT, resolveStage } from './v61_sim/helpers.mjs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { relative } from 'node:path';
import assert from 'node:assert/strict';

const [mode, dir='output/judgment'] = process.argv.slice(2);
const save = (key, data) => writeFileSync(`${dir}/${key}.json`, JSON.stringify(data), {flag:'wx'});
async function compile(ref=process.env.REFERENCE) {
  const plugins=[];
  if(mode==='judgment' && ref!=='92a9496') plugins.push({name:'trace',setup(b){
    b.onLoad({filter:/battleEngine\.ts$/},({path})=>{
      const code=process.env.SWORD_BASE?readFileSync('output/sword/before/battleEngine.ts','utf8'):ref?execFileSync('git',['show',ref+':src/engine/battleEngine.ts'],{encoding:'utf8'}):readFileSync(path,'utf8');
      let contents=code.replace('      executeArenaRound(state);',`
      const events=executeArenaRound(state);
      if(process.env.STUDY.startsWith('replay')) (state.trace??=[]).push({
        round:guard,events:events.filter(x=>['cast','rage','death','heal','shield','damage'].includes(x.type)),
        units:state.units.map(u=>[u.uid,u.deityId,u.hp,u.maxHp,u.rage])});
      for(const ev of events){
        const u=state.units.find(u=>u.uid===(ev.casterUid||ev.sourceUid));
        if(ev.type==='cast') u[ev.skillKind]=(u[ev.skillKind]||0)+1;
        if(ev.bonusLabel==='剑印')u.marks=(u.marks||0)+ev.effective;
        if(ev.type==='death')state.units.find(u=>u.uid===ev.targetUid).firstDeath ||= guard;
      }`);
      if(process.env.SWORD_POWER){
        const power=Number(process.env.SWORD_POWER);
        assert(power>0 && power<=1);
        const needle='effAtk * (SWORD_DAMAGE_PERCENT / 100) * sm.stacks';
        assert(contents.includes(needle));
        contents=contents.replace(needle,'effAtk * '+power+' * sm.stacks');
      }
      if(process.env.SWORD_DRAIN) {
        const drain=Number(process.env.SWORD_DRAIN);
        assert(Number.isInteger(drain)&&drain>=0&&drain<=100);
        const needle='suppress(state,tg,SWORD_DRAIN,events,actor)';
        assert(contents.includes(needle));
        contents=contents.replace(needle,'suppress(state,tg,'+drain+',events,actor)');
      }
      const inject=(needle,extra)=>{
        assert(contents.includes(needle),needle);
        contents=contents.replace(needle,needle+'\n'+extra);
      };
      inject('state.spirit -= card.cost;',`
        const paidBy=state.units.find(u=>u.uid===card.ownerDeityUid);
        if(paidBy) paidBy.paid=(paidBy.paid||0)+card.cost;`);
      contents=contents.replace('if (owner) owner.statsDealt += share;',`if(owner) {
        owner.statsDealt += share;
        if(opts.isTrue)owner.trueHits=(owner.trueHits||0)+share;
      }`);
      inject('target.statsTaken += effective + shieldAbsorbed;',`
        if(source && !opts.card && !opts.damageShares && target.team!==source.team){
          const value=effective+shieldAbsorbed;
          if(opts.isTrue)source.trueHits=(source.trueHits||0)+value;
          if(opts.isCounter)source.counter=(source.counter||0)+value;
        }`);
      inject('target.alive = false;',`
        if(source && target.team!==source.team && !opts.card && !opts.damageShares)source.kills=(source.kills||0)+1;`);
      inject('if (!existing && additiveStatus(spec.kind)) grantStat(target.statuses[target.statuses.length - 1],sourceUid,spec.value,turns);',`
        const giver=state.units.find(u=>u.uid===sourceUid);
        if(giver && isBuff(spec.kind))giver.ups=(giver.ups||0)+1;
        if(giver && isDebuff(spec.kind))giver.downs=(giver.downs||0)+1;`);
      inject('const paid=before-target.rage;', 'if(caster)caster.drain=(caster.drain||0)+paid;');
      if(process.env.ABLATE==='link'||process.env.ABLATE==='ward'||process.env.ABLATE==='opening')
        contents=contents.replace("if (elder && hasBond(playerSynergies,'sanqing'))","if (false)");
      if(process.env.ABLATE==='link')contents=contents.replaceAll("hasBond(state.playerSynergies,'sanqing')","false");
      if(process.env.ABLATE==='ward') contents=contents.replace("if (elder && !getStatus(elder,", "if (false && elder && !getStatus(elder,");
      if(process.env.ABLATE==='drain') contents=contents.replace('suppress(state,tg,BOND.quell,events,jade)','void 0');
      if(process.env.ABLATE==='mark') contents=contents.replace("&& takeProc(state,'jadeSeal:'+target.uid)",'&& false');
      if(process.env.ABLATE==='stats') contents=contents.replace('const st = bondStats(playerSynergies,','const st = bondStats(playerSynergies.filter(b=>b.id!=="sanqing"),');
      if(process.env.ABLATE==='rage') contents=contents.replace('addRage(u, BOND.zixiaoRage','addRage(u, 0');
      return {contents,loader:'ts'};
    });
  }});
  if(process.env.SWORD_BASE)plugins.push({name:'sword-base',setup(b){
    b.onLoad({filter:/[\\/](bonds|deities|fieldNotes)\.ts$/},({path})=>({
      loader:'ts',contents:readFileSync('output/sword/before/'+path.split(/[\\/]/).pop(),'utf8')
    }));
  }});
  if(ref)plugins.push({name:'baseline',setup(b){
    b.onLoad({filter:/[\\/]src[\\/].*\.ts$/},({path})=>({
      loader:'ts',contents:execFileSync('git',['show',ref+':'+relative(REPO_ROOT,path).replaceAll('\\','/')],{encoding:'utf8'})
    }));
  }});
  const contents = ['scripts/v61_sim/engine_exports','src/data/recommendedLineups']
    .map(path=>"export * from './"+path+"';").join('\n');
  const { outputFiles }=await build({stdin:{contents,resolveDir:REPO_ROOT},
    write:false, bundle:true, platform:'node', format:'esm',plugins});
  return 'data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64');
}
function full(engine,t={},heroLevel=50) {
  return buildSave(engine,{formation:[],treasures:[],scrolls:[],...t,heroLevel,
    treasureLevel:Math.floor(heroLevel/2.5),awakenedMode:heroLevel===50?'all':'none'});
}
function sample(rng,pool,n) {
  const candidates = pool.slice();
  assert(n<=pool.length);
  return Array.from({length:n},()=>candidates.splice(Math.floor(rng()*candidates.length),1)[0]);
}
const sum=a=>a.reduce((v,x)=>v+x,0);
const mean=a=>sum(a)/a.length;
const wins = ({runs}) => sum(runs.map(x=>x[0]));
function battle(e,s,[floor,seed]) {
  const {winner,rounds,state}=e.simulateFullBattle(resolveStage(e,floor),s,seed,process.env.NO_CARDS?'naive_no_cards':'tactical');
  assert(state.phase==='finished'&&state.winner);
  const hp=team=>mean(state.units.filter(u=>u.team===team).map(u=>u.alive?u.hp/u.maxHp:0));
  const row=[Number(winner==='player'),Math.round(1000*(hp('player')-hp('enemy'))),rounds];
  row.push(state.units.filter(u=>u.team==='player').map(u=>
    [u.deityId,u.statsDealt,u.statsTaken,u.statsHealed,u.statsShielded,u.statsGuarded||0,u.statsControl||0,+u.alive,u.rage,u.basic||0,u.ultimate||0,u.exclusive||0,u.marks||0,u.firstDeath||0,u.trueHits||0,u.counter||0,u.kills||0,u.statsAssist||0,u.ups||0,u.downs||0,u.paid||0,u.drain||0]));
  row.push(state.totalCardsPlayed,e.formationPower(s).total,state.units.filter(u=>u.team==='enemy').map(u=>u.deityId));
  if(state.trace)row.push(state.trace);
  return row;
}
async function play(bundle, jobs) {
  const start=performance.now();
  const n=Math.min(8,Number(process.env.MYTH_WORKERS??4),jobs.length);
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

if (isMainThread) {
  mkdirSync(dir,{recursive:true});
  if(mode==='judgment') {
    const read=k=>JSON.parse(readFileSync('output/v721/peakrun/'+k+'.json','utf8'));
    const teams=read('repeat').map(r=>r.t);
    const key=process.env.STUDY||'base';
    process.env.STUDY=key;
    const matches=Array.from({length:Number(process.env.COUNT||60)},(_,i)=>
      [261+(i*47)%150,Number(process.env.SEED||1927000000)+i*257]);
    const jobs=teams.map(t=>({t,matches}));
    if(key.startsWith('course')) jobs.splice(0,jobs.length,...read('standard').map(({t,matches})=>({t,matches})));
    if(process.env.ABLATE) jobs.splice(0,4,...jobs.slice(1,3));
    if(key==='base'||key.startsWith('final')||key==='blind3') for(const k of ['repeat','seats','stall'])
      for(const r of read(k)){
        const cases=r.matches.filter((_,i)=>r.runs[i][2]>1000 || k==='stall');
        if(cases.length)jobs.push({t:r.t,matches:cases});
      }
    const bundle=await compile(),e=await import(bundle);
    if(key.startsWith('replay'))jobs.splice(0,jobs.length,{t:teams[2],matches:[[395,889033329]]});
    if(key==='stress'){
      const old=await import(await compile('92a9496'));
      const stage=old.buildEndlessStage(278);
      const pool=['best_owned','stage_counter','meta_top'].flatMap(m=>old.recommendLineups(full(old),stage,m));
      jobs.length=0;
      for(const {playable} of pool){
        const {formation,deckScrolls:scrolls,equippedTreasures:treasures}=playable;
        const t={formation,scrolls,treasures};
        const prev=old.simulateFullBattle(stage,full(old,t),16765206);
        console.log('V7',prev.rounds,prev.winner,formation.join(','));
        jobs.push({t,matches:[[278,16765206]],previous:prev.rounds});
      }
      const t={...teams[0],formation:['pangu','sha_wujing','laojun','hongjun','nuwa','guanyin'],
        treasures:['qian_kun_ding','zi_jin_gourd','jade_disc_fate','chaos_bell'],
        scrolls:['array_liangyi','art_golden_elixir','art_shift_formation','art_divine_focus']};
      jobs.push({t,matches:Array.from({length:120},(_,i)=>[180+(i*43)%290,7134411+i*383])});
    }
    if(key.startsWith('heroes')){
      const ids=e.PLAYABLE_DEITY_IDS,rng=mulberry32(884412);
      assert.equal(ids.length,32);
      jobs.length=0;
      for(let j=0;j<(key==='heroesFinal'?12:6);j++){
        const order=sample(rng,ids,32);
        for(let i=0;i<32;i++){
          const formation=Array.from({length:6},(_,k)=>order[(i+k)%32]);
          const t={...teams[0],formation};
          jobs.push({t,matches:[35,190,300,380].map((n,k)=>[n+Math.floor(rng()*30),Math.floor(rng()*2**32)])});
        }
      }
      save(key+'Names',Object.fromEntries(ids.map(id=>[id,e.DEITIES[id].name])));
    }
    if(key.startsWith('blind')){
      const rng=mulberry32(47293711);
      const course=[50,181,261,361,411].flatMap((start,k)=>Array.from({length:[40,40,80,120,120][k]},()=>
        [start+Math.floor(rng()*[100,80,100,50,90][k]),Math.floor(rng()*2**32)]));
      for(const j of jobs.slice(0,4))j.matches=course;
    }
    if(key.startsWith('range')){
      const rng=mulberry32(2765411);
      const course=[30,181,261,361,411].flatMap((start,k)=>Array.from({length:40},()=>
        [start+Math.floor(rng()*[100,80,100,50,50][k]),Math.floor(rng()*2**32)]));
      for(const j of jobs.slice(0,4))j.matches=course;
    }
    if(key.startsWith('diagnostic')) {
      const rng=mulberry32(712905);
      const chosen=Array.from({length:90},()=>[320+Math.floor(rng()*160),Math.floor(rng()*2**32)]);
      for(const j of jobs)j.matches=chosen;
    }
    if(key.startsWith('sword')){
      const rng=mulberry32(Number(process.env.SEED||315022));
      const course=Array.from({length:Number(process.env.COUNT||90)},(_,i)=>
        [i%5===0?60+Math.floor(rng()*150):300+Math.floor(rng()*200),Math.floor(rng()*2**31)]);
      const variants=[teams[2],teams[1],read('standard')[3].t,
        {...teams[2],formation:['pangu','tongtian','xifang','nuwa','baize','hou_yi']},
        {...teams[2],formation:['sun_wukong','tongtian','yang_jian','hongjun','luohou','nuwa']},
        {...teams[2],formation:['laojun','tongtian','donghuang','hongjun','luohou','nuwa']},
        teams[0],teams[3]];
      jobs.splice(0,jobs.length,...variants.slice(0,Number(process.env.TEAMS||8)).map(t=>({t,matches:course})));
    }
    if(key==='swordVerify'){
      const rows=['courseSword','blind40','swordHold','randomSword'].flatMap(file=>
        JSON.parse(readFileSync('output/sword/'+file+'.json','utf8')).map(({t,matches})=>({t,matches})));
      jobs.splice(0,jobs.length,...rows);
    }
    if(key==='randomSword'){
      const roster=JSON.parse(readFileSync('output/judgment/heroesFinal.json','utf8'));
      jobs.splice(0,jobs.length,...roster.filter(r=>r.t.formation.includes('tongtian')).map(({t,matches})=>({t,matches})));
    }
    const out=await play(bundle,jobs);
    save(key,out);
    console.log(out.map(r=>[wins(r),r.runs.length,Math.max(...r.runs.map(x=>x[2]))]));
  }
} else {
  const engine=await import(workerData);
  parentPort.on('message',j=>{
    if(!j)return parentPort.close();
    const s=full(engine,j.t);
    const runs=j.matches.map(m=>battle(engine,s,m));
    parentPort.postMessage({i:j.i,b:j.b,runs});
  });
}
