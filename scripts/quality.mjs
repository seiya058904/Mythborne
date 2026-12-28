import {build} from 'esbuild';
import {buildSave,mulberry32} from './v61_sim/helpers.mjs';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {writeFileSync,readFileSync} from 'node:fs';
const base=['laojun','donghuang','nuwa','tongtian','hongjun','luohou'];
const heroes='ao_bing yang_jian nezha kunpeng guanyin jiang_ziya pangu hongjun luohou tongtian nuwa sun_wukong'.split(' ');
const gear={treasures:['qian_kun_ding','zi_jin_gourd','jade_disc_fate','chaos_bell'],scrolls:['array_liangyi','art_golden_elixir','art_shift_formation','art_divine_focus']};
const formations=[
 base,['pangu','donghuang',...base.slice(2)],['pangu','donghuang','sha_wujing',...base.slice(3)],
 ['laojun','xifang','nuwa',...base.slice(3)],
 ['kunpeng','sun_wukong','yuanshi','tongtian','hong_haier','luohou'],
 ['laojun','pangu',...base.slice(2)],['xifang','pangu',...base.slice(2)],
 ['laojun','donghuang','xifang',...base.slice(3)],
 ['laojun','donghuang','nuwa','sun_wukong','hongjun','luohou'],
 ['baize','zhu_bajie','jiang_ziya','nezha','yunxiao','yang_jian'],
 ['guanyin','ao_bing','tieshan','kunpeng','wen_zhong','sun_wukong']
];
const perm=a=>a.length?a.flatMap(x=>perm(a.filter(y=>y!==x)).map(p=>[x,...p])):[[]];
export async function engine(){
 const plugins=process.argv.includes('--duration')?[{name:'audit-only',setup(ctx){
  ctx.onLoad({filter:/battleEngine\.ts$/},args=>{
   let contents=readFileSync(args.path,'utf8');
   for(const [from,to] of [
    ['let hpDmg = Math.max(1, Math.round(dmg));','if(globalThis.auditMode==="tempo" && !opts.isTrue && !opts.isDot && !opts.isReaction && !opts.isCounter) dmg*=1+Math.min(1,Math.max(0,state.round-15)*.08); let hpDmg = Math.max(1, Math.round(dmg));'],
    ['spec.value * trialRecovery(state,src) * factor','spec.value * trialRecovery(state,src) * factor * (target.team==="enemy" && globalThis.auditMode==="shield" ? .5 : 1)'],
    ['def.baseStats.hp * lvScale * 1.18','def.baseStats.hp * lvScale * 1.18 * (globalThis.auditMode==="health" ? .75 : 1)']
   ]){
    if(contents.split(from).length!==2)throw Error(from);
    contents=contents.replace(from,to);
   }
   return {contents,loader:'ts'};
  });
 }}]:[];
 const b=await build({plugins,stdin:{contents:`
 export * from './scripts/v61_sim/engine_exports';
 export {tuckCard} from './src/engine/battleEngine';
 export * from './src/engine/saveManager';
 export * from './src/engine/progression';
 export * from './src/data/recommendedLineups';
 `,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false});
 return import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].contents).toString('base64'));
}
function battle(e,j){
 globalThis.auditMode=j.mode;
 const save=buildSave(e,{...gear,...j.load,formation:j.team,heroLevel:j.lv,treasureLevel:j.lv===50?20:j.lv/2,awakenedMode:j.lv===50?'all':'none'});
 const stage=e.buildEndlessStage(j.f);
 const {state:s}=e.createBattleState(stage,save,j.seed);
 const initialEnemyHp=s.units.filter(u=>u.team==="enemy").reduce((v,u)=>v+u.maxHp,0);
 let behind=0,uses=0,casts=0,hp30=-1,recovery=0,shield=0;
 const side=t=>s.units.filter(u=>u.team===t);
 const frac=t=>side(t).reduce((v,u)=>v+(u.alive?u.hp:0),0)/side(t).reduce((v,u)=>v+u.maxHp,0);
 while(!s.winner){
  if(s.round>51)throw Error('guard');
  while(s.phase==='player_planning'&&s.cardsPlayedThisRound<3){
   const force=j.force&&s.hand.find(c=>c.sourceId===j.id&&e.previewCardPlay(s,c.uid).playable);
   const {tuckUid,sequence}=force?{sequence:[force.uid]}:e.planAutoTurn(s);
   if(tuckUid&&e.tuckCard(s,tuckUid).ok)continue;
   const card=s.hand.find(c=>c.uid===sequence[0]);
   if(!card||!e.playCard(s,card.uid).ok)break;
   if(card.sourceId===j.id)uses++;
  }
  if(s.winner)break;
  for(const ev of e.executeArenaRound(s))if(ev.type==='cast'&&ev.deityId===j.id&&ev.skillKind==='ultimate'&&side('player').some(u=>u.uid===ev.casterUid))casts++;
  if(!s.winner&&side('player').filter(u=>u.alive).length+2<=side('enemy').filter(u=>u.alive).length)behind=1;
  if(s.round===31&&!s.winner){
   hp30=frac('enemy');
   const max=side('enemy').reduce((v,u)=>v+u.maxHp,0);
   recovery=side('enemy').reduce((v,u)=>v+u.statsHealed,0)/max;
   shield=side('enemy').reduce((v,u)=>v+u.statsShielded,0)/max;
  }
 }
 const u=side('player').find(u=>u.deityId===j.id);
 return {...j,...(j.mode?{initialEnemyHp}:{}),w:+(s.winner==='player'),round:s.round,hp:frac('player'),behind,hp30,recovery,shield,...(u?{uses,casts,damage:u.statsDealt,heal:u.statsHealed,protect:u.statsShielded,alive:+u.alive}:{})};
}
if(!isMainThread){
 const e=await engine();
 parentPort.on('message',batch=>parentPort.postMessage(batch.map(j=>battle(e,j))));
}else if(process.argv[1]?.endsWith('quality.mjs')){
 const e=await engine(),jobs=[];
 const teams=[...formations,...e.EMPIRICAL_META_LINEUPS.map(m=>m.formation)];
 const verify=process.argv.includes('--verify');
 const duration=process.argv.includes('--duration');
 const cross=process.argv.includes('--cross');
 if(cross){
  const old=JSON.parse(readFileSync('docs/qualityBaseline.json','utf8'))[0];
  for(const i of [0,3,17])for(const kit of ['old','new'])for(let n=0;n<48;n++){
   jobs.push({kind:'cross',i,kit,team:i===17?old.formation:teams[i],load:kit==='old'?old:gear,lv:50,f:260+n,seed:734017+n*311});
  }
  for(const seed of [171931,238713])for(const team of perm(teams[10]))jobs.push({kind:'repeat',i:10,lv:36,f:55,team,seed});
 }else if(duration){
  for(const i of [0,3,5])for(const mode of ['control','shield','health','tempo'])for(let n=0;n<32;n++){
   const f=280+n;
   jobs.push({kind:'duration',mode,i,team:teams[i],lv:50,f,seed:992117+n*197});
  }
 }else if(verify){
  const old=JSON.parse(readFileSync('docs/qualityBaseline.json','utf8'));
  for(let n=0;n<96;n++){
   const f=[66,154,240,320][n%4]+Math.floor(n/4),seed=380521+n*407;
   [...old,...formations.slice(0,9).map(formation=>({formation,...gear}))].forEach((load,i)=>jobs.push({kind:'verify',i,team:load.formation,load,lv:50,f,seed,n}));
  }
 }else{
 for(const [i,lv,floors] of [[9,20,[5,15,30]],[10,36,[32,55,75]],[0,50,[71,204,281]]]){
  for(const f of floors)for(const team of perm(teams[i]))jobs.push({kind:'pos',i,lv,f,team,seed:91731+f});
 }
 for(let n=0;n<120;n++){
  const f=[60,120,200,280][n%4]+Math.floor(n/4),seed=771004+n*317;
  teams.forEach((team,i)=>jobs.push({kind:'team',i,team,lv:50,f,seed,n,...(i>=formations.length?{load:e.EMPIRICAL_META_LINEUPS[i-formations.length]}:{})}));
  for(const id of heroes){
   const team=[...formations[[0,9,10][Math.floor(n/4)%3]]];
   if(!team.includes(id))team[{tank:1,support:2,damage:3}[e.DEITIES[id].role]]=id;
   for(const force of [false,true])jobs.push({kind:'card',id,team,lv:50,f,seed,n,force});
  }
 }
 }
 const results=[];
 await Promise.all(Array.from({length:6},()=>new Promise((resolve,reject)=>{
  const worker=new Worker(new URL(import.meta.url),{argv:process.argv.slice(2)});
  const next=()=>jobs.length?worker.postMessage(jobs.splice(0,12)):worker.terminate().then(resolve);
  worker.on('message',r=>{results.push(...r);next()});worker.on('error',reject);next();
 })));
 results.sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
 writeFileSync(cross?'docs/qualityCross.json':duration?'docs/qualityDuration.json':verify?'docs/qualityVerify.json':'docs/quality.json',JSON.stringify(results));console.log(results.length);
}
