// From the repo root, run node scripts/v71_balance.mjs with these arguments
// in turn: "try resource", "pressure alternate", "confirm stable", "audit",
// "matrix", "benchmark", "summary". Outputs are write-once. To repeat the
// suite, set MYTHBORNE_BALANCE_DIR to a fresh directory. No game files change.
import { build } from 'esbuild';
import { buildSave, mulberry32, REPO_ROOT } from './v61_sim/helpers.mjs';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { execFileSync } from 'node:child_process';
import { join, relative } from 'node:path';
import assert from 'node:assert/strict';

const dir=process.env.MYTHBORNE_BALANCE_DIR||'output/v71/balance';
const [mode='benchmark',tag=mode]=process.argv.slice(2);
function persist(data) {
  assert(/^[\w-]+$/.test(tag));
  mkdirSync(dir,{recursive:true});
  writeFileSync(join(dir,tag+'.json'),JSON.stringify(data),{flag:'wx'});
}
async function compile(filter,change) {
  const plugins=change ? [{name:'controlled',setup(b){
    b.onLoad({filter},({path})=>({loader:'ts',contents:change(readFileSync(path,'utf8').replaceAll('\r\n','\n'),relative(REPO_ROOT,path).replaceAll('\\','/'))}));
  }}] : [];
  const contents=['scripts/v61_sim/engine_exports','src/data/packs','src/data/treasures','src/engine/progression','src/engine/saveManager','src/engine/battleEngine']
    .map(p=>'export * from "./'+p+'";').join('\n');
  const built=await build({stdin:{contents,resolveDir:REPO_ROOT},write:false,bundle:true,platform:'node',format:'esm',plugins});
  return 'data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].contents).toString('base64');
}
const revision=ref=>(_,path)=>execFileSync('git',['show',ref+':'+path],{encoding:'utf8'});
function replace(source,from,to) {
  assert(source.includes(from),from);
  return source.replace(from,to);
}
const baseTeam={
  formation:['nuwa','pangu','hongjun','yuanshi','tongtian','laojun'],
  treasures:['kaiti_axe','annihilation_mill','jade_disc_fate','chaos_bell'],
  scrolls:['art_divine_focus','art_battle_drum','array_jiuqu','art_weak_curse']
};
const parties=[
  baseTeam,
  {formation:['zhu_bajie','sha_wujing','sun_wukong','yang_jian','tang_sanzang','hong_haier'],treasures:['zi_jin_gourd','dinghai_pearls','feng_huo_banner','qian_kun_ding'],scrolls:['array_wuxing','guard_tishen','art_battle_drum','art_divine_focus']},
  {formation:['ao_bing','donghuang','nezha','wen_zhong','leizhenzi','yunxiao'],treasures:['taiji_scroll','dinghai_pearls','chaos_green_lotus','chaos_bell'],scrolls:['guard_dinghai','guard_jinguang','array_bagua','art_shift_formation']},
  {formation:['xingtian','luohou','niu_mowang','hou_yi','jiang_ziya','xifang'],treasures:['kaiti_axe','jin_gang_zhuo','shi_shen_spear','xuanyuan_sword'],scrolls:['array_zhuxian','art_aegis_bell','art_shift_formation','guard_qimen']}
];
const save=(e,t,level=50)=>buildSave(e,{...t,heroLevel:level,treasureLevel:Math.floor(level/2.5),awakenedMode:level===50?'all':'none'});
const quantile=(a,p)=>[...a].sort((x,y)=>x-y)[Math.ceil(p*a.length)-1];
const distribution=a=>({n:a.length,median:quantile(a,.5),p95:quantile(a,.95),p99:quantile(a,.99),max:Math.max(...a)});
async function benchmark(){
  // Restore event collection only. Both paths use the same public-state search, cache, skills and data.
  const allEvents=await compile(/[\\/]battleEngine\.ts$/,src=>{
    assert.equal((src.match(/isForecast\(state\) \? forecastEvents : \[\]/g)??[]).length,2);
    return src.replaceAll('isForecast(state) ? forecastEvents : []','[]')
      .replace('beginRound(state, forecastEvents);','beginRound(state, []);')
      .replace('if (exposed && !predicting) {','if (exposed) {')
      .replace('critEvents ??= predicting ? forecastEvents : [];','critEvents ??= [];');
  });
  const engines=await Promise.all([allEvents,await compile()].map(bundle=>import(bundle)));
  const samples=[[],[]], timings=[[],[]];
  let explored=0;
  for(let k=-48;k<384;k++){
    const i=k+48, slot=i%parties.length, floor=41+i%194;
    const team=parties[slot];
    const plans=[];
    for(const j of (i%8>=4?[1,0]:[0,1])){
      const e=engines[j], data=save(e,team), {state}=e.createBattleState(e.buildEndlessStage(floor),data,632809+i*79);
      const start=performance.now();
      plans[j]=e.planAutoTurn(state);
      const elapsed=performance.now()-start;
      if(k>=0){
        timings[j].push(elapsed);
        samples[j].push({slot,floor,seed:state.seed,ms:elapsed,explored:plans[j].explored});
      }
    }
    assert.deepEqual(plans[0],plans[1]);
    if(k>=0)explored+=plans[1].explored;
  }
  const result={node:process.version,warmups:48,compared:384,explored,baseline:distribution(timings[0]),optimized:distribution(timings[1])};
  console.log(result);
  persist({...result,samples});
}
if(isMainThread && mode==='benchmark')await benchmark();
const fight=(e,{team,level,seed,floor,id})=>{
  const data=save(e,team,level);
  const stage=e.buildEndlessStage(floor);
  const {winner,state,rounds}=e.simulateFullBattle(stage,data,seed,'tactical');
  const subject=state.units.find(u=>u.team==='player'&&u.deityId===id);
  for(const u of state.units){
    assert((u.revivals??0)<=3 && (u.hp>0)===u.alive && u.hp<=u.maxHp);
    assert(u.rage>=0&&u.rage<=100&&Number.isSafeInteger(u.hp));
  }
  const piles=[...state.drawPile,...state.discardPile,...state.hand,...state.sealedPile,...state.exhaustPile];
  assert.equal(new Set(piles.map(c=>c.uid)).size,14);
  assert.equal(piles.length,14);
  return {win:+(winner==='player'),rounds,dealt:subject?.statsDealt,guard:subject?.statsGuarded??0,
    healing:subject?.statsHealed,assist:subject?.statsAssist??0,control:subject?.statsControl??0,
    reactions:state.totalReactionsTriggered,guardians:state.totalGuardiansTriggered,arrays:state.totalArraysDeployed,
    revives:state.units.reduce((n,u)=>n+(u.revivals??0),0),maxRevives:Math.max(...state.units.map(u=>u.revivals??0)),
    spent:[...state.exhaustPile,...state.discardPile].map(c=>c.sourceId)};
};
if(!isMainThread){
  const engines=await Promise.all(workerData.bundles.map(b=>import(b)));
  for(const [i,j] of workerData.rows) parentPort.postMessage([i,engines.map(e=>fight(e,j))]);
}
async function pool(jobs,bundles) {
  const n=3;
  const started=Date.now();
  const output=jobs.map(j=>({...j}));
  await Promise.all(Array.from({length:n},(_,index)=>new Promise((resolve,reject)=>{
    const rows=jobs.flatMap((job,i)=>i%n===index?[[i,job]]:[]);
    const worker=new Worker(new URL(import.meta.url),{workerData:{rows,bundles}});
    worker.on('message',([i,runs])=>{output[i].runs=runs;})
      .on('exit',code=>code?reject(Error('worker '+code)):resolve()).on('error',reject);
  })));
  console.log(jobs.length*bundles.length,'games in',(Date.now()-started)/1000,'s');
  return output;
}
const detailFor=rows=>{
  const summary=[];
  for(const id of new Set(rows.map(r=>r.id))){
    const subset=rows.filter(r=>r.id===id);
    const results=subset[0].runs.map((_,i)=>{
      const data=subset.map(r=>r.runs[i]);
      const total=key=>data.reduce((n,x)=>n+x[key],0);
      return {wins:total('win'),dealt:Math.round(total('dealt')/subset.length),guard:Math.round(total('guard')/subset.length),
        rounds:total('rounds')/subset.length};
    });
    summary.push({id,n:subset.length,results});
  }
  return summary;
};
const focusGroups=[
  {formation:[null,'zhu_bajie','sha_wujing','tang_sanzang','yang_jian','hong_haier'],treasures:parties[1].treasures,scrolls:parties[1].scrolls},
  {formation:['ao_bing',null,'donghuang','yuanshi','wen_zhong','yunxiao'],treasures:parties[2].treasures,scrolls:parties[2].scrolls},
  {formation:['pangu',null,'niu_mowang','jiang_ziya','tieshan','xifang'],treasures:parties[3].treasures,scrolls:parties[3].scrolls},
  {...parties[0],formation:['pangu','nuwa','hongjun','yuanshi',null,'laojun']}
];

function focusTeams(reps,seed0){
  const jobs=[];
  for(const id of ['sun_wukong','xingtian','hou_yi']){
    for(const level of [25,50]){
      for(const [i,t] of focusGroups.entries()){
        const formation=t.formation.map(x=>x??id);
        if(id==='hou_yi'&&i<3){
          const a=formation.indexOf(id);
          [formation[3],formation[a]]=[formation[a],formation[3]];
        }
        const team={...t,formation};
        const center=level===25?[19,21,22,38][i]:[62,69,79,234][i];
        for(let j=0;j<reps;j++){
          const floor=Math.round(center*(.58+((j*37)%101)/110));
          jobs.push({id,level,team,group:i,seed:seed0+level*1000+i*100+j,floor});
        }
      }
    }
  }
  return jobs;
}
function withoutRoles(src) {
  src=replace(src,'if (duelMark) defVal *= 1 - duelPenetration(duelMark.stacks);','if (duelMark) defVal *= Math.max(0.5, 1 - duelMark.stacks * DUEL.defPen);');
  src=replace(src,"    if (direct && source?.deityId === 'hou_yi' && !isFrontRow(source) && !isFrontRow(target)) defVal *= .40;\n",'');
  const start=src.indexOf('      // A volley suppresses');
  const end=src.indexOf('      if (actor.alive && tg.alive) resolveMarks',start);
  assert(start>0 && end>start && end-start<500);
  return src.slice(0,start)+src.slice(end);
}
async function tryRoles(){
  const changed=await compile(/[\\/]battleEngine\.ts$/,src=>{
    src=withoutRoles(src);
    src=replace(src,'prevDuelStacks = getStatus(tg, \'duel\')?.stacks ?? prevDuelStacks;',`prevDuelStacks = getStatus(tg, 'duel')?.stacks ?? prevDuelStacks;
          if (prevDuelStacks >= 3 && takeProc(state,'monkey:'+actor.uid)) addRage(actor,25,events,state);`);
    src=replace(src,`if (source?.deityId==='xingtian' && opts.isCounter) defVal *= .50;`,`if (source?.deityId==='xingtian' && opts.isCounter) defVal *= .50;
    if (direct && source?.deityId==='hou_yi' && !isFrontRow(source) && !isFrontRow(target)) defVal*=.40;`);
    return replace(src,`Math.round(getEffectiveAtk(state, target) * 1.12), { isCounter: true, element: target.element }, events);`,`Math.round(getEffectiveAtk(state, target) * 1.12), { isCounter: true, element: target.element }, events);
      addRage(target,20,events,state);`);
  });
  const rows=await pool(focusTeams(16,4328904),[await compile(/[\\/]battleEngine\.ts$/,withoutRoles),changed]);
  const summary=detailFor(rows);console.log(JSON.stringify(summary));persist({summary,rows});
}
if(isMainThread && mode==='try')await tryRoles();
async function tryPressure(){
  const changed=await compile(/[\\/]battleEngine\.ts$/,src=>{
    src=withoutRoles(src);
    src=replace(src,`if (duelMark) defVal *= Math.max(0.5, 1 - duelMark.stacks * DUEL.defPen);`,
    `if (duelMark) defVal *= duelMark.stacks >= 3 ? .15 : 1 - duelMark.stacks * DUEL.defPen;
    if (direct && source?.deityId==='hou_yi' && !isFrontRow(source) && !isFrontRow(target)) defVal*=.40;`);
    src=replace(src,'if (actor.alive && tg.alive) resolveMarks(state, actor, tg, events);',`
      if (actor.deityId==='hou_yi' && tg.alive && !isFrontRow(actor) && !isFrontRow(tg)) suppress(state,tg,25,events,actor);
      if (actor.alive && tg.alive) resolveMarks(state, actor, tg, events);`);
    return replace(src,`Math.round(getEffectiveAtk(state, target) * 1.12), { isCounter: true, element: target.element }, events);`,`Math.round(getEffectiveAtk(state, target) * 1.12), { isCounter: true, element: target.element }, events);
      if (target.hp*2<=target.maxHp) healUnit(state,target,target,target.maxHp*.12,events);`);
  });
  const rows=await pool(focusTeams(30,7328904),[await compile(/[\\/]battleEngine\.ts$/,withoutRoles),changed]);
  const summary=detailFor(rows);console.log(JSON.stringify(summary));persist({summary,rows});
}
if(isMainThread && mode==='pressure')await tryPressure();

async function confirm(){
  const games=focusTeams(48,9456230).filter(j=>j.id!=='xingtian');
  const rows=await pool(games,[await compile(/[\\/]battleEngine\.ts$/,withoutRoles),await compile()]);
  const summary=detailFor(rows);console.log(JSON.stringify(summary));persist({summary,rows});
}
if(isMainThread && mode==='confirm')await confirm();
// Each archetype has a test seat per row. If the subject is already present,
// swap it with the occupant. Otherwise only the test seat changes.
function matrixJobs(e){
  const groups=[
    ['紫霄',baseTeam.formation,['jade_disc_fate','kaiti_axe','annihilation_mill','chaos_bell'],baseTeam.scrolls,[44,205]],
    ['西行',parties[1].formation,['yu_jing_bottle','huang_jin_rope','ren_shen_branch','zi_jin_gourd'],['guard_tishen','art_golden_elixir','array_liangyi','art_spirit_breath'],[16,61]],
    ['水雷',parties[2].formation,['taiji_scroll','dinghai_pearls','chaos_green_lotus','ba_jiao_fan'],['array_wuxing','guard_jinguang','guard_qingxin','guard_dinghai'],[19,72]],
    ['武道',parties[3].formation,['jin_jiao_scissors','jin_gang_zhuo','shi_shen_spear','xuanyuan_sword'],['array_zhuxian','art_aegis_bell','art_shift_formation','guard_qimen'],[22,82]],
    ['火剑',['niu_mowang','sun_wukong','nezha','tieshan','tongtian','hong_haier'],['feng_huo_banner','zhuxian_sword_map','pangu_banner','fantian_yin'],['art_break_array','art_battle_drum','art_weak_curse','art_divine_focus'],[18,65]],
    ['护阵',['ao_bing','donghuang','pangu','fuxi','nuwa','guanyin'],['qian_kun_ding','luo_shu_hetu','merit_golden_lotus','hongmeng_ruler'],['array_bagua','array_jiuqu','guard_qimen','guard_tishen'],[16,74]]
  ];
  const jobs=[];
  for(const level of [25,50]) for(const [i,[group,base,treasures,scrolls,center]] of groups.entries()){
    for(const id of e.PLAYABLE_DEITY_IDS){
      const role=e.DEITIES[id].role;
      const slot=i%3+(['tank','warrior'].includes(role)?0:3);
      const formation=[...base],prior=formation.indexOf(id);
      if(prior>=0)formation[prior]=base[slot];
      formation[slot]=id;
      assert.equal(new Set(formation).size,6);
      for(let j=0;j<8;j++){
        const seed=20261227+level*1000+i*100+j;
        const floor=Math.round(center[+(level===50)]*(.70+j*.115));
        jobs.push({id,team:{formation,treasures,scrolls},group,level,seed,floor,slot});
      }
    }
  }
  assert.deepEqual(new Set(jobs.flatMap(j=>j.team.treasures)),new Set(e.ALL_TREASURE_IDS));
  assert.deepEqual(new Set(jobs.flatMap(j=>j.team.scrolls)),new Set(e.ALL_SCROLL_IDS));
  return jobs;
}
async function matrix(){
  const current=await compile();
  const e=await import(current);
  const rows=await pool(matrixJobs(e),[current]);
  const all=rows.map(r=>r.runs[0]);
  const summary={games:all.length,wins:all.reduce((n,r)=>n+r.win,0),rounds:distribution(all.map(r=>r.rounds)),
    storms:all.filter(r=>r.rounds>=31).length,revivals:all.reduce((n,r)=>n+r.revives,0),maxRevives:Math.max(...all.map(r=>r.maxRevives))};
  console.log(summary);
  persist({summary,rows});
}
if(isMainThread && mode==='matrix')await matrix();
async function audit(){
  const current = await compile(), e=await import(current);
  const original = await import(await compile(/[\\/]src[\\/].*\.ts$/,revision('92a9496')));
  const powers=[];
  let matched=0;
  for(let l=1;l<=50;l++){
    const profile=save(e,baseTeam,l);
    for(const id of e.PLAYABLE_DEITY_IDS) for(const awakened of [false,true]){
      const o={...profile.roster[id],awakened};
      const rated=e.assess(o);
      assert.deepEqual(rated,original.assess(o)); matched++;
      if((l===25&&!awakened)||(l===50&&awakened))powers.push({id,name:e.DEITIES[id].name,level:l,awakened,total:rated.total});
    }
  }
  const rng=mulberry32(9249237), draws=100000, odds=[], naturalSource=20000;
  for (const [kind,tiers] of [['hero',e.PACK_TIERS],['treasure',e.TREASURE_PACK_TIERS]]){
    const isHero=kind==='hero';
    for (const pack of Object.values(tiers)) {
      const s=e.createFreshSave(0);
      s.roster={};
      const expected=isHero?e.heroOdds(s,pack.id).rates.map(r=>({id:r.id,p:r.chance})):
        Object.entries(pack.weights).map(([id,w])=>({id,p:w/100}));
      assert(Math.abs(expected.reduce((n,r)=>n+r.p,0)-1)<1e-12);
      const counts={};
      for(let i=0;i<draws;i++){
        // On an empty collection, Set insertion order exposes the first draw
        // without relying on the subsequently sorted reveal array.
        const owned=new Set();
        if(isHero)e.rollPackCards(pack.id,0,0,owned,rng);
        else e.rollTreasurePack(pack.id,0,0,owned,rng);
        const first=owned.values().next().value;
        const id=isHero?first:e.TREASURES[first].tier;
        counts[id]=(counts[id]??0)+1;
      }
      assert.equal(Object.values(counts).reduce((n,c)=>n+c,0),draws);
      const samples=expected.map(x=>({...x,count:counts[x.id]??0}));
      const entry={kind,id:pack.id,name:pack.name,samples};
      if(isHero){
        let actual=0;
        s.freePacks[pack.id]=naturalSource;
        for(let i=0;i<naturalSource;i++){
          const result=e.openBoosterPack(s,pack.id,rng);
          assert(result.ok);
          actual+=result.source;
        }
        entry.source={expected:e.sourceChance[pack.id],count:actual};
      }
      odds.push(entry);
    }
  }
  let pityCases=0;
  for(const [kind,tiers] of [['hero',e.PACK_TIERS],['relic',e.TREASURE_PACK_TIERS]]){
    const isHero=kind==='hero';
    const limits=isHero?[5,60]:[6,20];
    for(const tier of Object.keys(tiers)) for(let a=0;a<limits[0];a++)for(let b=0;b<limits[1];b++)for(const roll of [0,.23,.75,.999999]){
      const sample=(isHero?e.rollPackCards:e.rollTreasurePack)(tier,a,b,new Set(),()=>roll);
      assert((isHero?sample.nextPityEpic:sample.nextPitySupreme)<limits[0]);
      assert((isHero?sample.nextPityLegend:sample.nextPityChaos)<limits[1]);
      const first=sample.pulls;
      if(b===limits[1]-1)assert(first.some(p=>isHero?p.rarity===4:p.tier==='chaos'));
      if(a===limits[0]-1)assert(first.some(p=>isHero?p.rarity>=3:p.tier==='supreme'||p.tier==='chaos'));
      pityCases++;
    }
  }
  const wallet=e.createFreshSave(0), stages=[];
  for(const stage of [...e.CAMPAIGN_STAGES,...Array.from({length:81},(_,i)=>e.buildEndlessStage(i+1))]){
    const reward=e.claimBattleVictory(wallet,stage,stage.id);
    const before=JSON.stringify(wallet);
    assert(e.claimBattleVictory(wallet,stage,stage.id).alreadyClaimed);
    assert.equal(before,JSON.stringify(wallet));
    stages.push({id:stage.id,gold:wallet.gold,jade:wallet.jade,source:wallet.daoSource,reward});
  }
  const cost={standard:e.growthTotalCost('deity','pangu',1,50),origin:e.growthTotalCost('deity','hongjun',1,50),
    relic:e.growthTotalCost('treasure','jade_disc_fate',1,20)};
  const starts=e.ORIGIN_TARGETS.map(t=>({id:t.id,goal:t.goal,packs:Math.ceil(t.goal/e.PACK_TIERS.primordial.originStep)}));
  const data={matched,powers,pityCases,draws,naturalSource,odds,cost,stages,starts};
  console.log({matched,pityCases,draws,cost,starts});
  persist(data);
}
if(isMainThread && mode==='audit')await audit();

function compare(rows) {
  const {n,results:[before,after]}=detailFor(rows)[0];
  const flips=winning=>rows.filter(({runs:[a,b]})=>a.win!==b.win&&b.win===winning).length;
  return {n,before,after,gained:flips(1),lost:flips(0)};
}

async function summarize(){
  const read=key=>JSON.parse(readFileSync(join(dir,key+'.json'),'utf8'));
  const {powers,odds,draws,stages,...audit}=read('audit');
  const {samples,...benchmark}=read('benchmark');
  assert.equal(samples[0].length,benchmark.compared);
  const e=await import(await compile());
  const paired=key=>{
    const {rows}=read(key);
    return Array.from(new Set(rows.map(r=>r.id)),id=>{
      const data=rows.filter(r=>r.id===id);
      const stages=[25,50].map(level=>({level,...compare(data.filter(r=>r.level===level))}));
      const groups=['西行','水雷','武道','紫霄'].map((group,i)=>({group,...compare(data.filter(r=>r.group===i))}));
      return {id,name:e.DEITIES[id].name,...compare(data),stages,groups};
    });
  };
  const {summary,rows}=read('matrix');
  const groups=[...new Set(rows.map(r=>r.group))];
  const heroes=powers.map(p=>{
    const data=rows.filter(r=>r.id===p.id&&r.level===p.level);
    assert.equal(data.length,48);
    const scores=groups.map(group=>{
      const subset=data.filter(r=>r.group===group);
      return {group,slot:subset[0].slot+1,wins:subset.reduce((n,r)=>n+r.runs[0].win,0)};
    });
    const stats=Object.fromEntries(['dealt','guard','healing','assist','control'].map(key=>[key,
      Math.round(data.reduce((n,r)=>n+r.runs[0][key],0)/data.length)]));
    return {...p,n:data.length,wins:scores.reduce((n,r)=>n+r.wins,0),...stats,scores};
  });
  const items=(key,ids,defs)=>ids.map(id=>{
    const data=rows.filter(r=>r.team[key].includes(id));
    return {id,name:defs[id].name,equipped:data.length,inDiscardOrExhaust:data.filter(r=>r.runs[0].spent.includes(id)).length};
  });
  const rolls=odds.map(({samples,...o})=>({...o,maxDeviationPP:
    Math.max(...samples.map(s=>Math.abs(s.count/draws-s.p)))*100}));
  const checkpoints=stages.filter(s=>['5-3','endless-36','endless-81'].includes(s.id));
  const matrix={...summary,heroes,treasures:items('treasures',e.ALL_TREASURE_IDS,e.TREASURES),
    scrolls:items('scrolls',e.ALL_SCROLL_IDS,e.SECRET_SCROLLS)};
  const confirmed=paired('stable');
  const alternatives=[
    {name:'斗痕三层每回合回怒一次，刑天反击回怒，后羿只穿防',tests:paired('resource')},
    {name:'斗痕三层穿防85%，刑天残血反击回血，后羿穿防并压怒',tests:paired('alternate')}
  ];
  const method=[
    '基准只恢复预演时的事件与状态快照，保留相同出牌算法。毫秒计时，计划对象逐项比对。',
    '实战用正式引擎的战术出牌。25级初相配10级灵宝，50级证道配20级灵宝。分档同时改变等级、形态、灵宝与敌方层数。',
    '配对战各组固定同层同种子。对照组仅撤销两位神将的机制强化，敌我同时生效。不同阵容共用种子，胜差不等同于单卡独立效应。',
    '矩阵每个主题每档八层。各主题敌方层数不同，不能横向排强弱。伤害含吸收的护盾，未计过量伤害。storms 是进入第31回合的场次。',
    '灵宝与秘卷按携带场次和结算时进入弃牌或消耗区的场次记数，不代表触发次数。',
    '每个卡池空收藏抽首张，神将按卡、灵宝按品级核对。道源另按整包统计。保底遍历计数器与四个固定随机值。',
    '资源按新存档顺序首通且无额外消费，逐关检验同笔结算重试。始源包数按只开洪荒圣卷、没有提前抽中该神将计算。'
  ];
  persist({version:'7.1',method,benchmark,confirmed,alternatives,matrix,
    audit:{...audit,draws,rolls,checkpoints,checkedStages:stages.length}});
  console.log(confirmed,rolls);
}
if(isMainThread && mode==='summary')await summarize();
