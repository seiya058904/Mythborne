// Node scripts/v7_sim/phase2.mjs audit | rotations TAG [count] | search TAG | verify TAG | pilot TAG | advisor TAG
// Bundle current gameplay once per variant. Workers receive compiled text, never a second implementation.
import {build} from 'esbuild';
import {buildSave, mulberry32, REPO_ROOT} from '../v61_sim/helpers.mjs';
import {Worker, isMainThread, workerData, parentPort} from 'node:worker_threads';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {relative} from 'node:path';
import assert from 'node:assert/strict';

const dir='output/phase2/';
const [mode,tag='audit',arg]=process.argv.slice(2);
const load=name=>JSON.parse(readFileSync(dir+name+'.json','utf8'));
function save(name,data){
  assert(/^[\w-]+$/.test(name));
  writeFileSync(dir+name+'.json',JSON.stringify(data),{flag:'wx'});
}
// Substitute only the indicated mechanic from the previous revision in memory.
// Anchors are intentionally strict. If the skill changes the study must be reviewed.
function revertOne(id,now,old){
  now=now.replaceAll('\r\n','\n');old=old.replaceAll('\r\n','\n');
  function prior(pattern,added=false){
    const match=(s,n)=>{
      const matches=s.match(pattern)??[];
      assert.equal(matches.length,n,id+' '+pattern);
      return matches[0]??'';
    };
    const found=match(now,1),original=match(old,added?0:1);
    assert.notEqual(found,original);
    now=now.replace(found,original);
  }
  switch(id){
    case 'pangu':prior(/^  if\(direct && target.hp>0 && target.deityId==='pangu'[\s\S]+?(?=^  let intercepted = false;)/gm);break;
    case 'xifang':prior(/^    if \(pkey === 'xifang_lotus'\)[\s\S]+?(?=^    } else if \(pkey === 'yuhuang_edict')/gm);break;
    case 'donghuang':prior(/^        \{isCounter:true, isTrue:true, bonusLabel:empowered[\s\S]+?(?=^    } else if \(tDef\?\.passive.key === 'bajie_counter')/gm);break;
    case 'kunpeng':
      prior(/^        if \(heroSkill === 'kunpeng_ex'\)[\s\S]+?(?=^        return \{ col, units, priority \};)/gm,true);
      prior(/^    if \(source\?\.deityId === 'kunpeng' && \(direct \|\| opts.isCounter\) &&\n.*\n/gm,true);
      break;
    case 'xingtian':
      prior(/^    if \(source\?\.deityId==='xingtian' && opts.isCounter\).*\n/gm,true);
      prior(/^      applyDamage\(state, target, source, Math.round\(getEffectiveAtk\(state, target\) \* (?:1\.12|0\.78)\).*/gm);
      break;
    case 'tongtian':prior(/^            const detDmg = Math.round\(effAtk .*/gm);break;
    case 'luohou':prior(/^    if \(direct && source\?\.deityId === 'luohou'\) defVal .*/gm);break;
    case 'sun_wukong':prior(/^export const DUEL = .*/gm);break;
    case 'guard_tishen':prior(/^  guard_tishen: \{[\s\S]+?^    cost: \d+,/gm);break;
    default:throw Error(id);
  }
  return now;
}
const compile=async (ref='',filter=/[\\/]src[\\/].*\.ts$/,variant='')=>{
  const plugins=ref?[{name:'revision',setup(b){
    b.onLoad({filter},({path})=>{
      const old=execFileSync('git',['show',ref+':'+relative(REPO_ROOT,path).replaceAll('\\','/')],{encoding:'utf8'});
      return {loader:'ts',contents:variant?revertOne(variant,readFileSync(path,'utf8'),old):old};
    });
  }}]:[];
  const contents=[
    'export * from "./scripts/v61_sim/engine_exports";',
    ...['data/recommendedLineups','data/packs','engine/saveManager','engine/growth','engine/campaignPlan','engine/battleEngine','engine/progression','engine/trials','data/treasures']
      .map(m=>'export * from "./src/'+m+'";'),
  ].join('\n');
  const r=await build({stdin:{contents,resolveDir:REPO_ROOT},write:false,bundle:true,platform:'node',format:'esm',plugins});
  return 'data:text/javascript;base64,'+Buffer.from(r.outputFiles[0].contents).toString('base64');
};
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
function sample(rng,pool,n){
  const a=[...pool];
  for(let i=0;i<n;i++){const k=i+Math.floor(rng()*(pool.length-i));[a[k],a[i]]=[a[i],a[k]];}
  return a.slice(0,n);
}
function full(e,t={},level=50){
  return buildSave(e,{formation:[],treasures:[],scrolls:[],...t,heroLevel:level,treasureLevel:Math.floor(level/2.5),awakenedMode:level===50?'all':'none'});
}
function fight(e,s,{floor,seed,id}){
  const stage=typeof floor==='number'?e.buildEndlessStage(floor):e.CAMPAIGN_STAGES.find(c=>c.id===floor);
  const {winner,state,rounds}=e.simulateFullBattle(stage,s,seed,'tactical');
  assert(state.phase==='finished'&&state.winner);
  const side=t=>state.units.filter(u=>u.team===t);
  const hp=t=>mean(side(t).map(u=>u.alive?u.hp/u.maxHp:0));
  const u=id&&side('player').find(u=>u.deityId===id);
  return [+(winner==='player'),rounds,Math.round((hp('player')-hp('enemy'))*1000),state.totalCardsPlayed,
    ...(u?[u.statsDealt,u.statsHealed+u.statsShielded,u.statsGuarded??0,u.statsAssist??0,u.statsControl??0,+u.alive]:[])];
}
function run(e,job){
  const s=job.s??full(e,job.t,job.level);
  return job.matches.map(m=>fight(e,s,{...m,id:job.id}));
}
async function pool(jobs,bundles) {
  const n=Math.min(Number(process.env.MYTH_WORKERS??8),jobs.length);
  const output=jobs.map(j=>({...j,runs:[]}));
  const start=performance.now();
  let completed=0;
  await Promise.all(Array.from({length:n},(_,index)=>new Promise((resolve,reject)=>{
    const batch=jobs.flatMap((j,i)=>i%n===index?[{j,i}]:[]);
    const worker=new Worker(new URL(import.meta.url),{workerData:{batch,bundles}});
    worker.on('message',({i,runs})=>{
      output[i].runs=runs;
      completed+=runs.flat().length;
    }).on('error',reject).on('exit',code=>code?reject(Error('worker '+code)):resolve());
  })));
  console.log(completed,'games',Math.round((performance.now()-start)/1000),'s');
  return output;
}
function rotationJobs(e,n,base) {
  const jobs=[];
  for(const level of [25,50])for(const [index,ids] of [e.PLAYABLE_DEITY_IDS,e.ALL_TREASURE_IDS,e.ALL_SCROLL_IDS].entries()){
    const kind=['formation','treasures','scrolls'][index];
    for(let b=0;b<n;b++){
      const seed=base+level*100000+index*10000+b*100;
      const rng=mulberry32(seed);
      const t={formation:sample(rng,e.PLAYABLE_DEITY_IDS,6),treasures:sample(rng,e.ALL_TREASURE_IDS,4),scrolls:sample(rng,e.ALL_SCROLL_IDS,4)};
      const slot=b%t[kind].length;
      t[kind][slot]=null;
      let lo=1,hi=level===50?175:55;
      const candidates=ids.filter(id=>!t[kind].includes(id));
      const replace=id=>({...t,[kind]:t[kind].map(v=>v??id)});
      for(let i=0;i<6;i++){
        const floor=(lo+hi)>>1;
        if(fight(e,full(e,replace(sample(rng,candidates,1)[0]),level),{floor,seed:seed+i})[0])lo=floor;else hi=floor;
      }
      const matches=[.78,.94,1.08,1.23].flatMap((f,i)=>[0,1].map(j=>({floor:Math.max(1,Math.round(lo*f)),seed:seed+10+i*2+j})));
      for(const id of candidates){
        const team=replace(id);
        jobs.push({kind,b,id,level,t:team,matches,power:e.formationPower(full(e,team,level)).total});
      }
    }
  }
  return jobs;
}
async function main(){
  mkdirSync(dir,{recursive:true});
  const current=await compile(),e=await import(current);
  const baseline=async()=>compile('faed56f');
  if(mode==='audit'){
    const orig=await import(await compile('92a9496')),prev=await import(await baseline());
    const rows=[];
    for(const id of e.PLAYABLE_DEITY_IDS){
      for(let level=1;level<=50;level++)for(const awakened of [false,true]){
        const o={...full(e,{},level).roster[id],awakened};
        const p=e.assess(o);
        assert.deepEqual(p,orig.assess(o));
        if(level===50&&awakened)rows.push({id,name:e.DEITIES[id].name,role:e.DEITIES[id].role,old:prev.assess(o).total,total:p.total});
      }
    }
    rows.sort((a,b)=>b.total-a.total);
    save(tag,{rows,treasures:Object.fromEntries(e.ALL_TREASURE_IDS.map(id=>[id,e.TREASURES[id].name])),scrolls:Object.fromEntries(e.ALL_SCROLL_IDS.map(id=>[id,e.SECRET_SCROLLS[id].name]))});
    console.log(rows.map(x=>x.name+x.total).join(' '));
    for(const floor of [100,150,200]){
      const s=full(e);
      const rec=e.recommendLineups(s,e.buildEndlessStage(floor),'best_owned')[0];
      console.log(floor,rec.playable);
      Object.assign(s,rec.playable);
      const t=performance.now();
      console.log(Array.from({length:10},(_,seed)=>fight(e,s,{floor,seed}).slice(0,2)),performance.now()-t);
    }
  }else if(mode==='rotations'){
    const before=await baseline();
    const jobs=rotationJobs(await import(before),Number(arg||6),tag.startsWith('fit')?131000000:142000000);
    console.log('blocks ready',jobs.length);
    save(tag,await pool(jobs,[before,current]));
  }else if(mode==='isolate'){
    const ids=['luohou','kunpeng','sun_wukong','tongtian','xingtian','pangu','donghuang','xifang','guard_tishen'];
    const bundles=[current];
    for(const id of ids){
      const filter=id==='sun_wukong'?/[\\/]engine[\\/]battleLinks\.ts$/:
        id==='guard_tishen'?/[\\/]data[\\/]scrolls\.ts$/ : /[\\/]engine[\\/]battleEngine\.ts$/;
      bundles.push(await compile('faed56f',filter,id));
    }
    const held=load(arg??'holdout').filter(r=>ids.includes(r.id));
    const jobs=held.map(({runs,...job})=>({...job,variant:1+ids.indexOf(job.id)}));
    const measured=await pool(jobs,bundles);
    for(const [i,item] of measured.entries())assert.deepEqual(item.runs[1],held[i].runs.at(-1));
    for(const id of ids){
      const rows=measured.filter(r=>r.id===id);
      assert(rows.length);
      console.log(id,...[0,1].map(j=>rows.flatMap(r=>r.runs[j]).reduce((n,x)=>n+x[0],0)));
    }
    save(tag,measured);
  }else if(mode==='pilot'){
    const rows=load(arg);
    const old=await compile('faed56f',/[\\/]engine[\\/]autoPlanner\.ts$/);
    const jobs=rows.filter(r=>r.kind==='formation'&&r.b%2===0).map(({runs,...j})=>j);
    save(tag,await pool(jobs,[old,current]));
  }else if(mode==='search'){
    const rng=mulberry32(389709);
    const heroes=['luohou','tongtian','pangu','xifang','fuxi','donghuang','sun_wukong','tieshan','yuhuang','hong_haier','baize','zhao_gongming','jiang_ziya','guanyin','wen_zhong','kunpeng'];
    const relics=['jade_disc_fate','chaos_green_lotus','hongmeng_ruler','annihilation_mill','chaos_bell','kaiti_axe','zi_jin_gourd','qian_kun_ding','zhuxian_sword_map','shi_shen_spear'];
    const scrolls=['art_battle_drum','art_weak_curse','array_jiuqu','art_shift_formation','art_divine_focus','array_wuxing','art_golden_elixir','guard_tishen','guard_dinghai','guard_qingxin','array_bagua','art_break_array'];
    const common=['nuwa','hongjun','laojun','yuanshi'];
    const groups=['formation','treasures','scrolls'];
    const draw=a=>sample(rng,a,1)[0];
    const randomTeam=()=>{
      const core=sample(rng,common,draw([2,3,4,4]));
      return {formation:sample(rng,[...core,...sample(rng,heroes,6-core.length)],6),
        treasures:sample(rng,relics,4),scrolls:sample(rng,scrolls,4)};
    };
    const change=t=>{
      const clone=structuredClone(t);
      const k=draw([0,0,1,2,3]);
      if(k===3){
        const [i,j]=sample(rng,[0,1,2,3,4,5],2);
        [clone.formation[i],clone.formation[j]]=[clone.formation[j],clone.formation[i]];
      }else{
        const list=clone[groups[k]];
        const pool=k===0?[...heroes,...common]:k===1?relics:scrolls;
        list[Math.floor(rng()*list.length)]=draw(pool.filter(id=>!list.includes(id)));
      }
      return clone;
    };
    const seedTeam=carry=>({formation:['nuwa','pangu','hongjun','yuanshi',carry,'laojun'],
      treasures:['kaiti_axe','annihilation_mill','jade_disc_fate','chaos_bell'],
      scrolls:['art_divine_focus','art_battle_drum','array_jiuqu','art_weak_curse']});
    const seeds=heroes.filter(h=>h!=='pangu').map(seedTeam);
    const distinct=(teams,n,limit)=>{
      const selected=[],seen=new Map();
      for(const t of teams){
        const key=[...t.formation].sort().join();
        if((seen.get(key)??0)>=limit || selected.some(c=>JSON.stringify(t)===JSON.stringify(c)))continue;
        selected.push(t);seen.set(key,(seen.get(key)??0)+1);
        if(selected.length===n)break;
      }
      return selected;
    };
    let parents=seeds;
    const rounds=[];
    for(let i=0;i<3;i++){
      const matches=Array.from({length:[10,14,22][i]},(_,j)=>({floor:[156,181,206][i]+(j*23+3*i)%75,seed:160000000+1000*i+17*j}));
      const children=Array.from({length:240},(_,j)=>i===0&&j<90?randomTeam():change(draw(parents)));
      const candidates=distinct([...parents,...children],[180,128,80][i],i===0?4:8);
      const rows=await pool(candidates.map(t=>({t,matches})),[current]);
      const score=row=>mean(row.runs[0].map(([w,n,h])=>w+.0002*h-.002*w*n));
      rows.sort((a,b)=>score(b)-score(a));
      parents=distinct(rows.map(r=>r.t),20,4);
      rounds.push(rows);
      console.log('generation',i,candidates.length,score(rows[0]),rows[0].t);
      save(tag+'-g'+i,rows);
    }
    const finalists=distinct(rounds[2].map(r=>r.t),12,2);
    const matches=Array.from({length:120},(_,j)=>({floor:181+j%60+20*Math.floor(j/60),seed:170000000+233*j}));
    const finalistsTest=await pool([...finalists,seedTeam('luohou'),seedTeam('tongtian'),e.EMPIRICAL_META_LINEUPS[0]].map(t=>({t,matches})),[current]);
    save(tag,finalistsTest);
    console.log('holdout wins',finalistsTest.map(r=>r.runs[0].reduce((n,x)=>n+x[0],0)));
  }else if(mode==='reference'){
    const rows=load(arg);
    const launch=await import(await compile('92a9496'));
    const restored=await import(await compile('faed56f',/[\\/]engine[\\/]power\.ts$/));
    save(tag,rows.map(r=>[launch,restored].map(engine=>engine.formationPower(full(engine,r.t,r.level)).total)));
  }else if(mode==='reprice'){
    const rows=load(arg);
    save(tag,rows.map(r=>e.formationPower(full(e,r.t,r.level)).total));
  }else if(mode==='rating'){
    const before=await import(await baseline());
    const jobs=rotationJobs(before,Number(arg||8),190000000);
    const rows=await pool(jobs,[current]);
    for(const r of rows)r.newPower=e.formationPower(full(e,r.t,r.level)).total;
    save(tag,rows);
  }else if(mode==='verify'){
    const rows=load('holdout'),tour=load('tour'),summit=load('summit');
    const bids=rows.map(r=>e.formationPower(full(e,r.t,r.level)).total);
    const picks=e.recommendLineups(full(e),e.buildEndlessStage(310),'meta_top').filter(r=>r.id.startsWith('meta_peak_'));
    const matches=Array.from({length:240},(_,j)=>({floor:181+j%220,seed:183000000+131*j}));
    const jobs=picks.map((r,i)=>{
      const {formation,equippedTreasures:treasures,deckScrolls:scrolls}=r.playable;
      const t={formation,treasures,scrolls};
      const pick=[0,1,6,13][i];
      assert.deepEqual(t,tour[pick].t);
      assert.deepEqual(t,summit.find(r=>r.i===pick).t);
      return {t,name:r.title,code:r.id,pick,matches};
    });
    const result=await pool(jobs,[current]);
    save(tag,{result,bids});
    console.log(result.map(r=>[r.name,r.runs[0].reduce((n,x)=>n+x[0],0)]));
  }else if(mode==='odds'){
    const prev=await import(await baseline()),rng=mulberry32(811017);
    // Track the first draw via the *first* Set.add, before the sorted reveal.
    const first=(n,fn)=>{
      const counts={},set=new Set();
      let next=false;
      set.add=function(id){
        if(next)counts[id]=(counts[id]??0)+1;
        next=false;
        return Set.prototype.add.call(this,id);
      };
      for(let i=0;i<n;i++){set.clear();next=true;fn(set);}
      assert.equal(Object.values(counts).reduce((x,y)=>x+y),n);
      return counts;
    };
    const n=300000,heroes={},relics={},bonus={};
    // No system storage in this isolated runner. Exercise the actual reward path.
    const store=new Map();
    globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
    for(const key in e.PACK_TIERS){
      const rates=e.heroOdds({...e.createFreshSave(1),roster:{}},key).rates;
      const counts=first(n,set=>e.rollPackCards(key,0,0,set,rng));
      heroes[key]=rates.map(({id,chance,rarity})=>({id,chance,rarity,k:counts[id]??0}));
      store.clear();
      const s=e.createFreshSave(1);
      s.freePacks[key]=20000;
      let k=0;
      for(let i=0;i<20000;i++)k+=e.openBoosterPack(s,key,rng).source;
      bonus[key]=[e.sourceChance[key],k/20000];
    }
    for(const key in e.TREASURE_PACK_TIERS){
      const counts=first(n,set=>e.rollTreasurePack(key,0,0,set,rng));
      const k={};
      for(const [id,v] of Object.entries(counts)){
        const t=e.TREASURES[id].tier;
        k[t]=(k[t]??0)+v;
      }
      relics[key]={k,weights:e.TREASURE_PACK_TIERS[key].weights};
    }
    const cycles=[prev,e].map(engine=>{
      const results=[];
      for(let i=0;i<10000;i++){
        const rng=mulberry32(87710000+i),owned=new Set();
        let a=0,b=0,originProgress=0,luohou=0,hongjun=0,packs=0;
        while(!(luohou&&hongjun)){
          const r=engine.rollPackCards('primordial',a,b,owned,rng,{originProgress});
          a=r.nextPityEpic;b=r.nextPityLegend;originProgress=r.nextOriginProgress;
          assert(++packs<120);
          if(owned.has('luohou')&&!luohou)luohou=packs;
          if(owned.has('hongjun')&&!hongjun)hongjun=packs;
        }
        results.push([luohou,hongjun,packs]);
      }
      return [0,1,2].map(i=>{
        const x=results.map(r=>r[i]).sort((a,b)=>a-b);
        return {mean:mean(x),p10:x[1000],median:x[5000],p90:x[9000],max:x.at(-1)};
      });
    });
    const s=e.createFreshSave(1),path=[];
    const stages=[...e.CAMPAIGN_STAGES,...Array.from({length:25},(_,i)=>e.buildEndlessStage(i+1))];
    for(const st of stages){
      const r=e.stagePrizes(s,st);
      s.jade+=r.jade;
      s.clearedStages.push(st.id);
      if(r.bonusPack)s.freePacks[r.bonusPack]++;
      const gifts=Object.entries(s.freePacks).reduce((v,[k,n])=>v+n*e.PACK_TIERS[k].originStep,0);
      path.push({id:st.id,jade:s.jade,gifts,progress:gifts+Math.floor(s.jade/420)*13});
    }
    const growth=Object.fromEntries(['hongjun','luohou','nuwa','sun_wukong','nezha'].map(id=>[id,[e.growthTotalCost('deity',id,1,50),e.trialStatus(s,id).cost]]));
    save(tag,{n,heroes,relics,cycles,path,bonus,growth});
    console.log(cycles,path.filter(x=>x.id==='5-3'||x.progress>=750).slice(0,8),growth);
  }else if(mode==='random'){
    const t=load('tour')[1].t;
    const s=full(e,t),deck={},size=20000;
    const rng=mulberry32(84321);
    const arena=(id,count)=>{
      const save=full(e,{formation:[id]},25);
      const enemies=Array.from({length:count},(_,i)=>({deityId:'enemy_yaksha',slot:3+i,level:1,hpMult:1000,atkMult:.1}));
      const st={...e.CAMPAIGN_STAGES[0],enemies};
      return ()=>e.createBattleState(st,save,Math.floor(rng()*2**32)).state;
    };
    const monkey=arena('sun_wukong',1),peng=arena('kunpeng',1),zhao=arena('zhao_gongming',3);
    const counts={crit:0,buff:0,dodge:0,hits:0,targets:[0,0,0],hand:0};
    for(let i=0;i<size;i++){
      const {state}=e.createBattleState(e.CAMPAIGN_STAGES[0],s,Math.floor(rng()*2**32));
      counts.hand=state.hand.length;
      for(const c of state.hand)deck[c.sourceId]=(deck[c.sourceId]??0)+1;
      const m=monkey(),w=m.units[0]; w.crit=.30;w.spd=900;
      const action=e.executeArenaRound(m);
      counts.crit+=Number(action.find(v=>v.type==='damage'&&v.sourceUid===w.uid).crit);
      counts.buff+=+!!e.getStatus(w,'atk_up');
      const k=peng(),p=k.units[0];p.spd=150;
      // Player always acts first. The basic raises 150 SPD by 25%, rounded to 188.
      assert.equal(e.getEffectiveSpd(k,p),150);
      const hit=e.executeArenaRound(k).find(v=>v.type==='damage'&&v.targetUid===p.uid);
      assert.equal(e.getEffectiveSpd(k,p),188);
      counts.hits+=+!!hit;
      counts.dodge+=+!!hit?.dodged;
      const z=zhao(),h=z.units[0];h.spd=900;h.rage=100;h.plannedAction='ultimate';
      const shots=e.executeArenaRound(z).filter(v=>v.type==='damage'&&v.sourceUid===h.uid);
      assert.equal(shots.length,4);
      for(const v of shots)counts.targets[z.units.findIndex(u=>u.uid===v.targetUid)-1]++;
    }
    console.log(counts,deck);
    save(tag,{size,counts,deck});
  }else if(mode==='summit'){
    const teams=load('tour');
    const matches=Array.from({length:150},(_,j)=>({floor:261+j,seed:175000000+239*j}));
    const jobs=[1,2,6,13,0,3,8,9].map(i=>({t:teams[i].t,i,matches}));
    for(const [part,id,alt] of [
      ['formation','tieshan','pangu'],['formation','laojun','xifang'],['formation','luohou','tongtian'],
      ['treasures','zi_jin_gourd','kaiti_axe'],['treasures','chaos_bell','chaos_green_lotus'],
      ['scrolls','array_jiuqu','art_shift_formation'],['scrolls','art_weak_curse','guard_tishen'],
      ['scrolls','art_battle_drum','array_wuxing']]){
      const t=structuredClone(jobs[0].t);
      assert(t[part].includes(id));
      t[part][t[part].indexOf(id)]=alt;
      jobs.push({t,i:alt,matches});
    }
    const rows=await pool(jobs,[current]);
    save(tag,rows);
    console.log(rows.map(r=>[r.i,r.runs[0].reduce((n,x)=>n+x[0],0)]));
  }else if(mode==='advisor'){
    const prev=await import(await baseline());
    const rng=mulberry32(37999),jobs=[];
    for(let i=0;i<8;i++){
      const s=full(e);
      const growth=full(e,{},25);
      const pick=(map,n)=>Object.fromEntries(sample(rng,Object.entries(map),n));
      if(i===1){delete s.roster.luohou;delete s.roster.hongjun;}
      if(i>=2){
        s.roster=pick(s.roster,10+i*3);
        s.treasures=pick(s.treasures,5+2*i);
        s.unlockedScrolls=sample(rng,s.unlockedScrolls,4+2*i);
        if(i%2)for(const k of sample(rng,Object.keys(s.roster),8))s.roster[k]=growth.roster[k];
      }
      for(const floor of [112,149,186,223,260]){
        const st=e.buildEndlessStage(floor);
        for(const mode of ['best_owned','stage_counter']){
          const matches=Array.from({length:10},(_,j)=>({floor,seed:201000000+i*10000+floor*10+j}));
          for(const engine of [prev,e]){
            const start=performance.now();
            const t=engine.recommendLineups(s,st,mode)[0].playable;
            const elapsed=performance.now()-start;
            for(const [list,valid] of [[t.formation,Object.keys(s.roster)],[t.equippedTreasures,Object.keys(s.treasures)],[t.deckScrolls,s.unlockedScrolls]]){
              assert.equal(list.length,new Set(list).size);
              assert(list.every(id=>valid.includes(id)));
            }
            jobs.push({s:{...s,...t},profile:i,mode,floor,elapsed,matches});
          }
        }
      }
    }
    const rows=await pool(jobs,[current]);
    save(tag,rows);
    for(const mode of ['best_owned','stage_counter'])console.log(mode,[0,1].map(k=>mean(rows.filter((r,i)=>r.mode===mode&&i%2===k).flatMap(r=>r.runs[0].map(x=>x[0])))));
  }else throw Error(mode);
}
if(isMainThread)await main();
else {
  const engines=await Promise.all(workerData.bundles.map(src=>import(src)));
  for(const {i,j} of workerData.batch){
    const pair=j.variant?[engines[j.variant],engines[0]]:engines;
    parentPort.postMessage({i,runs:pair.map(e=>run(e,j))});
  }
}
