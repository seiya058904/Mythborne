// From root: node scripts/v7_sim/zenith.mjs TAG quick|probe|trace|impact|mixed|main|limit|gear|loadout|power [repeats] [threads] [celestial] [hero|all] [seedOffset]
import { build,version } from 'esbuild';
import { createHash } from 'node:crypto';
import { mkdirSync,writeFileSync,readFileSync } from 'node:fs';
import { relative,resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isMainThread,Worker,parentPort,workerData } from 'node:worker_threads';
import { REPO_ROOT as root,buildSave,mulberry32,resolveStage,summarizeBattle } from '../v61_sim/helpers.mjs';
import { kit,roles } from './rankSets.mjs';

const words=x=>x.split(' ');
const celestial=process.argv[6]==='celestial';
const newcomers=words('xifang donghuang yuhuang kunpeng');
const anchors=words('hongjun luohou tongtian yuanshi laojun pangu sun_wukong hong_haier nuwa fuxi');
if(celestial)anchors.push(...newcomers);
const fixed=[
 'ao_bing * nezha hou_yi wen_zhong baize',
 'zhu_bajie xingtian sha_wujing yang_jian * tang_sanzang',
 'sha_wujing * zhao_gongming leizhenzi yunxiao guanyin',
 'ao_bing niu_mowang jiang_ziya hou_yi tieshan *',
];
const floors=[35,42,48,53,57,63,69,77,38,44,50,55,60,65,73,82];
const pressure=[35,49,55,61,65,70,74,78,81,85,90,95,102,110,123,140];
function schedules(mode){
  if(mode==='main')return [['awakened',50,'all',floors],['initial',50,'none',floors],['story',25,'none',['3-3','4-3','5-3',4,8,12]]];
  if(mode==='mixed')return [['awakened',50,'all',[31,37,45,50,56,60,63,68,70,75,79,81,85,90,96,100]]];
  if(mode==='trace'||mode==='impact')return [['awakened',50,'all',floors]];
  if(mode==='gear')return [['awakened',50,'all',[45,48,51,54,57,60,63,66,69,72,75,78]]];
  if(mode==='loadout')return [['awakened',50,'all',celestial?[38,45,53,59,64,70,76,82]:floors]];
  if(mode==='power')return [];
  return [['awakened',50,'all',mode==='limit'?[1,20,46,61,75,80,87,94,100,110,120,131,150,180,200,240]:pressure]];
}
function teams(e,mode){
  const specs=[];
  if(celestial&&e.PLAYABLE_DEITY_IDS.length!==32)throw Error('Expected 32 recruitable heroes');
  function add(context,line,id,k,extra={}){
    const spec={context,id,formation:words(line.replace('*',id)),treasures:words(kit[k][3]),scrolls:words(kit[k][4]),...extra};
    for(const [ids,table] of [[spec.formation,e.DEITIES],[spec.treasures,e.TREASURES],[spec.scrolls,e.SECRET_SCROLLS]])
      if(ids.some(x=>!table[x])||new Set(ids).size!==ids.length)throw Error(context+' '+ids);
    const save=buildSave(e,spec), team=e.formationPower(save);
    spec.bonds=e.computeSynergies(spec.formation).map(b=>b.id);
    if(team.total!==team.deities+team.deck+team.treasures+team.resonance+team.bonds||team.bonds!==[...team.links,...team.characterBonds].reduce((s,x)=>s+x.score,0))
      throw Error('Power mismatch: '+line);
    specs.push({...spec,teamPower:team.total,role:e.DEITIES[id].role});
  }
  for(const [k,[label,line,alt]] of kit.entries()){
    if(mode==='main'||celestial&&mode==='loadout')for(const [index,id] of e.PLAYABLE_DEITY_IDS.entries()){
      if(mode==='loadout'&&index%kit.length!==k)continue;
      const a=words(line),role=e.DEITIES[id].role;
      if(e.DEITIES[a[2]].role===role)a[2]=alt;
      a[roles.indexOf(role)]=id;
      if(mode==='main')add(label,a.join(' '),id,k);
      else for(const [type,choices,column] of [['treasures',e.ALL_TREASURE_IDS,3],['scrolls',e.ALL_SCROLL_IDS,4]]){
        // One fourth-slot trial for every hero × choice. Keep the other
        // three items constant. A second non-overlapping core handles
        // the three items already equipped in the first pass.
        const first=words(kit[0][column]).slice(0,3),second=words(kit[2][column]).slice(0,3);
        for(const [core,options] of [[first,choices.filter(x=>!first.includes(x))],[second,first]])
          for(const choice of ['',...options])add(label+'-'+core[0],a.join(' '),id,k,
            {type,choice,[type]:choice?[...core,choice]:core});
      }
    }
    if(mode==='quick'||mode==='power'||mode==='trace')for(const id of anchors)add(label,fixed[k],id,k);
    if(mode==='impact')for(const id of newcomers)add(label,fixed[k],id,k);
    if(mode==='probe')for(const id of celestial?['hongjun','luohou',...newcomers,'fuxi','laojun','pangu','sun_wukong']:['hongjun','luohou'])add(label,fixed[k],id,k);
    if((mode==='gear'||!celestial&&mode==='loadout')&&k<2)for(const id of ['hongjun','luohou'])for(const [type,choices] of [['treasures',e.ALL_TREASURE_IDS],['scrolls',e.ALL_SCROLL_IDS]]){
      // Disjoint three-piece cores keep every item eligible somewhere.
      const core=mode==='loadout'?words(kit[2*k][type==='treasures'?3:4]).slice(0,3):[];
      for(const choice of ['',...choices])if(!core.includes(choice))
        add(label,fixed[k],id,k,{type,choice,[type]:choice?[...core,choice]:core});
    }
  }
  if(mode==='mixed'){
    // Six distinct seats, no candidate on the fixed five. Evaluate the
    // stacked parties separately so their smaller pool never biases ranks.
    const lines=[
      ['火系','* niu_mowang xingtian hou_yi tieshan baize',0],
      ['西行','zhu_bajie * sha_wujing yunxiao guanyin tang_sanzang',1],
      ['保命','sha_wujing ao_bing * hou_yi yunxiao guanyin',3],
      ['水雷','ao_bing nezha zhao_gongming * leizhenzi wen_zhong',2],
      ['武道','xingtian nezha zhao_gongming yang_jian * shen_gongbao',0],
      ['抢先','niu_mowang zhu_bajie jiang_ziya leizhenzi wen_zhong *',1],
      ['双清罗睺','pangu luohou kunpeng tongtian yuanshi *',3],
      ['双圣火攻','pangu donghuang sun_wukong yang_jian hong_haier *',2],
    ];
    const supports=words('hongjun laojun xifang yuhuang nuwa fuxi guanyin');
    for(const [j,[label,line,k]] of lines.entries()){
      const group=j<6?'open':'elite';
      for(const id of group==='open'?anchors:supports)add(label,line,id,k,{group});
    }
  }
  if(mode==='limit'||mode==='power'){
    for(const id of celestial?e.PLAYABLE_DEITY_IDS:anchors)add('solo','*',id,0,{treasures:[],scrolls:[]});
    for(const [k,line] of ['pangu + xingtian tongtian yuanshi *','pangu + tongtian laojun yuanshi *',
      'sha_wujing + ao_bing baize wen_zhong *','pangu + sha_wujing guanyin nuwa *'].entries())
      for(const mate of ['luohou','sun_wukong','nezha'])for(const id of ['hongjun','fuxi','tang_sanzang'])
        add(['缺老君','三清','常规','双疗'][k],line.replace('+',mate),id,k,{mate});
    if(celestial)for(const [k,line] of ['* + hongjun tongtian yuanshi laojun','* + luohou hongjun nuwa guanyin',
      '* + tongtian kunpeng hongjun luohou','* + xifang wen_zhong yuhuang fuxi'].entries()){
      const candidates=k<2?newcomers:k===2?['xifang','yuhuang','donghuang','fuxi']:['kunpeng','donghuang','hongjun','luohou'];
      for(const mate of ['pangu','ao_bing'])for(const id of candidates)
        add(['紫霄','补天','双祖','天庭'][k],line.replace('+',mate),id,k,{mate});
    }
  }
  return specs;
}

// Reproduce the tactical loop only for auditing per-cast effects. Check each
// replay against the production simulation, including each player's totals.
function audit(e,stage,save,seed,id,reference,mixed){
  const {state,events}=e.createBattleState(stage,save,seed);
  const hero=state.units.find(x=>x.team==='player'&&x.deityId===id);
  const stream=[...events];
  // The production result already tells us the exact number of rounds to replay.
  let guard=0;
  while(state.phase==='player_planning'){
    if(++guard>reference.rounds)throw Error('Unresolved replay: '+seed);
    let actions=0;
    while(state.phase==='player_planning'&&state.cardsPlayedThisRound<e.PLAYS_PER_ROUND){
      if(++actions>e.PLAYS_PER_ROUND+1)throw Error('No progress after exchange: '+seed);
      const {tuckUid,sequence}=e.planAutoTurn(state);
      if(tuckUid){
        const r=e.tuckCard(state,tuckUid);
        if(r.ok){stream.push(...r.events);continue}
      }
      if(!sequence[0])break;
      const r=e.playCard(state,sequence[0]);
      if(!r.ok)break;
      stream.push(...r.events);
    }
    if(state.phase==='player_planning')stream.push(...e.executeArenaRound(state));
  }
  if(state.winner!==reference.winner||state.round!==reference.rounds||
    JSON.stringify(state.units)!==JSON.stringify(reference.state.units))throw Error('Trace mismatch: '+seed);
  if(mixed){
    const friendly=new Set(state.units.filter(x=>x.team==='player').map(x=>x.uid));
    let rage=0,ult=0,hpLoss=0,openingHp=0,openingUlt=0,round=1;
    for(const x of stream){
      if(x.type==='round_start')round=x.round;
      if(x.type==='rage'&&friendly.has(x.targetUid)&&x.delta>0)rage+=x.delta;
      if(x.type==='cast'&&friendly.has(x.casterUid)&&x.skillKind==='ultimate'){
        ult++;
        if(round<=4)openingUlt++;
      }
      if(x.type==='damage'&&!friendly.has(x.targetUid)){
        hpLoss+=x.effective??0;
        if(round<=4)openingHp+=x.effective??0;
      }
    }
    const enemies=state.units.filter(x=>x.team==='enemy');
    const enemyHp=100*enemies.reduce((s,x)=>s+(x.alive?x.hp:0),0)/enemies.reduce((s,x)=>s+x.maxHp,0);
    return {rage,ult,hpLoss,openingHp,openingUlt,enemyHp};
  }
  let dao=0,souls=0,revived=false;
  const casts=[];
  for(const x of stream){
    if(x.type==='status'&&x.targetUid===hero.uid){
      dao=x.daoStacksAfter??dao;
      souls=x.demonSoulsAfter??souls;
    }
    if(x.type==='death_intercept'&&x.targetUid===hero.uid)revived=true;
    if(x.type==='cast'&&x.casterUid===hero.uid)casts.push({kind:x.skillKind,dao,souls,revived,swords:0,direct:0,heal:0});
    const cast=casts.at(-1);
    if(!cast||x.sourceUid!==hero.uid)continue;
    if(x.type==='damage'&&['剑印','余剑'].includes(x.bonusLabel))cast.swords++;
    if(x.type==='damage'&&!x.isReaction&&!x.isCounter&&!x.isDot)cast.direct+=x.effective??0;
    if(x.type==='heal')cast.heal+=x.amount;
  }
  const count=f=>stream.filter(f).length;
  const counters=stream.filter(x=>x.type==='damage'&&x.sourceUid===hero.uid&&x.isCounter&&
    ['扶摇反击','逍遥游','混沌钟鸣','太古钟魂'].includes(x.bonusLabel));
  const attacks=stream.filter(x=>x.type==='damage'&&x.sourceUid===hero.uid&&!x.isDot&&!x.isReaction);
  const absorbed=attacks.reduce((n,x)=>n+x.shieldAbsorbed,0);
  const pressure=attacks.reduce((n,x)=>n+(x.effective??0),absorbed);
  const unbroken=attacks.reduce((n,x)=>n+(x.shieldAfter>0?x.shieldAbsorbed:0),0);
  return {casts,dodges:count(x=>x.type==='damage'&&x.targetUid===hero.uid&&x.dodged),
    targeted:count(x=>x.type==='damage'&&x.targetUid===hero.uid&&!x.isCounter&&!x.isReaction&&!x.isDot),
    counters:counters.length,counterHp:counters.reduce((n,x)=>n+(x.effective??0),0),
    pressure,absorbed,unbroken};
}
function fight(e,task,spec){
  const {key,stage,seed,heroLevel,awakenedMode}=task;
  const save=buildSave(e,{...spec,heroLevel,treasureLevel:heroLevel*.4,awakenedMode});
  const result=e.simulateFullBattle(resolveStage(e,stage),save,seed,'tactical');
  const {units,won,avgHpPct,rounds,timeout,aliveCount}=summarizeBattle(e,result);
  if(rounds>e.ROUND_LIMIT||!result.state.winner||!units[spec.id])throw Error('Invalid battle: '+key);
  const players=result.state.units.filter(u=>u.team==='player');
  const peers=players.filter(u=>u.deityId!==spec.id);
  const sum=field=>peers.reduce((acc,u)=>acc+(u[field]??0),0);
  const hero=units[spec.id],hong=players.find(p=>p.deityId==='hongjun'),luo=players.find(p=>p.deityId==='luohou');
  return {...task,win:won,rounds,avgHpPct,alive:aliveCount,timeout,hero,
    ...(task.trace?audit(e,resolveStage(e,stage),save,seed,spec.id,result,!!spec.group):{}),
    allies:{hp:sum('maxHp'),dealt:sum('statsDealt'),healed:sum('statsHealed'),taken:sum('statsTaken'),alive:aliveCount-hero.alive},
    dao:hong?.daoStacks,souls:luo?.demonSouls?.length,revived:luo?Number(!!luo.passiveUsed):undefined,
    mate:spec.mate?units[spec.mate]:undefined};
}

function summary(specs,rows){
  const totals={};
  for(const r of rows){
    const s=specs[r.key], name=[r.band,s.id,s.mate,s.type,s.choice,s.mate?s.context:undefined].filter(Boolean).join('/');
    const stat=totals[name]??={n:0,wins:0};
    stat.n++;stat.wins+=r.win;
    for(const [k,x] of Object.entries({rounds:r.rounds,hp:r.avgHpPct,live:r.hero.alive,dealt:r.hero.dealt,
      healed:r.hero.healed,shield:r.hero.shielded,assist:r.hero.assist,allies:r.allies.alive,others:r.allies.dealt,dao:r.dao,souls:r.souls,revived:r.revived}))
      if(x!==undefined)stat[k]=(stat[k]??0)+x;
  }
  return Object.fromEntries(Object.entries(totals).map(([key,s])=>[key,{...Object.fromEntries(Object.entries(s)
    .map(([k,v])=>[k,k==='wins'||k==='n'?v:+(v/s.n).toFixed(3)])),winPct:+(s.wins*100/s.n).toFixed(1)}]));
}
async function run(){
  const [tag,mode='quick',times='2',threads='4']=process.argv.slice(2);
  if(!/^[\w-]+$/.test(tag??'')||!['quick','probe','trace','impact','mixed','main','limit','gear','loadout','power'].includes(mode)||!/^([1-9]|1\d)$/.test(times)||!/^[1-5]$/.test(threads))throw Error('Invalid arguments');
  const dir=resolve(root,celestial?'output/v7/celestial':'output/v7/zenith',tag),path=resolve(dir,'engine.mjs');
  mkdirSync(resolve(dir,'..'),{recursive:true});mkdirSync(dir);
  const save=(file,obj,indent=2)=>writeFileSync(resolve(dir,file+'.json'),JSON.stringify(obj,null,indent),{flag:'wx'});
  const hash=x=>createHash('sha256').update(x).digest('hex'),files={};
  const bundle=(await build({stdin:{resolveDir:root,contents:"export * from './scripts/v61_sim/engine_exports.ts'; export { tuckCard } from './src/engine/battleEngine.ts'; export { PLAYS_PER_ROUND } from './src/engine/handRules.ts';"},bundle:true,format:'esm',
    platform:'node',target:'node24',write:false,plugins:[{name:'snapshot',setup(b){b.onLoad({filter:/\.ts$/},({path})=>{
      const contents=readFileSync(path);files[relative(root,path).replaceAll('\\','/')]=hash(contents);
      return {contents,loader:'ts'};
    })}}]})).outputFiles[0].contents;
  writeFileSync(path,bundle,{flag:'wx'});
  const hero=process.argv[7]??'all',seedOffset=Number(process.argv[8]??0);
  if(!Number.isSafeInteger(seedOffset)||seedOffset<0||seedOffset>10000)throw Error('Invalid seed offset');
  const e=await import(pathToFileURL(path)),specs=teams(e,mode).filter(s=>hero==='all'||s.id===hero),cases=schedules(mode);
  if(!specs.length)throw Error('No matching team');
  const plan=[];
  for(let rep=0;rep<Number(times);rep++)for(const [band,heroLevel,awakenedMode,stages] of cases){
    const rng=mulberry32((mode==='mixed'?381742:762448)+(rep+seedOffset)*1303);
    for(const stage of stages){
      const seed=Math.floor(rng()*1e9);
      for(const key of specs.keys())plan.push({band,heroLevel,awakenedMode,rep,stage,seed,key,trace:['trace','impact','mixed'].includes(mode)||undefined});
    }
  }
  const roster={};
  for(const [band,heroLevel,awakenedMode] of schedules('main')){
    const save=buildSave(e,{...specs[0],heroLevel,awakenedMode});
    roster[band]=e.PLAYABLE_DEITY_IDS.map(id=>{
      const p=e.assess(save.roster[id]);
      if(e.cardPower(save,'deity',id).total!==p.total||e.tacticPower(save,'deity',id)!==p.tactic||
        e.AXES.reduce((s,k)=>s+p.profile[k],0)!==p.total)throw Error('Card mismatch: '+id);
      return {id,name:e.DEITIES[id].name,tier:e.deityAspect(id,awakenedMode==='all').tier,...p};
    }).sort((a,b)=>b.total-a.total);
  }
  save('snapshot',{mode,times,threads,hero,seedOffset,files,bundle:hash(bundle),sample:hash(JSON.stringify({specs,plan})),esbuild:version,node:process.version});
  save('cases',{specs,cases});save('roster',roster);
  console.log(tag,plan.length,roster.awakened.slice(0,12).map(x=>x.name+x.total).join(' '));
  if(!plan.length)return;
  const started=performance.now(),rows=[];
  const workers=Array.from({length:Number(threads)},()=>new Worker(new URL(import.meta.url),{workerData:{path,specs}}));
  try{
    const perBatch=Math.min(specs.length*8,1536);
    for(let start=0;start<plan.length;start+=perBatch){
      const batch=plan.slice(start,start+perBatch);
      const results=await Promise.all(workers.map((worker,i)=>new Promise((ok,fail)=>{
        const done=x=>{worker.off('error',fail);ok(x)};
        worker.once('message',done);worker.once('error',fail);
        worker.postMessage(batch.filter((_,j)=>j%workers.length===i));
      })));
      const ordered=batch.map((_,j)=>results[j%workers.length][Math.floor(j/workers.length)]);
      rows.push(...ordered);
      save('batch-'+rows.length,ordered,0);
      console.log(rows.length,Math.round((performance.now()-started)/1000)+'s',batch[0].band);
    }
  }finally{await Promise.all(workers.map(w=>w.terminate()))}
  save('summary',summary(specs,rows));save('done',{rows:rows.length,seconds:(performance.now()-started)/1000});
}
if(isMainThread)await run();
else{
  const e=await import(pathToFileURL(workerData.path));
  parentPort.on('message',batch=>parentPort.postMessage(batch.map(task=>fight(e,task,workerData.specs[task.key]))));
}
