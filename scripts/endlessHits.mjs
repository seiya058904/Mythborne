import {build} from 'esbuild';
import {buildSave} from './v61_sim/helpers.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
const b=await build({stdin:{contents:"export * from './scripts/v61_sim/engine_exports'; export {getEffectiveAtk} from './src/engine/battleEngine'",resolveDir:process.cwd()},plugins:[{name:'count',setup(b){
  b.onLoad({filter:/battleEngine\.ts$/},({path})=>{
    const src=readFileSync(path,'utf8');
    const needle='      executeArenaRound(state);';
    if(src.split(needle).length!==2)throw Error('Check simulation loop');
    return {loader:'ts',contents:src.replace(needle,`
      let cast;
      for (const ev of executeArenaRound(state)) {
        if(ev.type==='cast') cast=ev;
        if(ev.type!=='damage'||ev.isTrue||ev.isCounter||ev.isReaction||ev.isDot||ev.sourceUid!==cast?.casterUid)continue;
        const actor=state.units.find(u=>u.uid===ev.sourceUid);
        if(actor.team==='enemy')(state.hits??=[]).push([cast.skillKind,ev.amount+ev.shieldAbsorbed,ev.effective,actor.isBoss?1:0]);
      }`)};
  });
}}],bundle:true,format:'esm',platform:'node',write:false});
const e=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].contents).toString('base64'));
const rows=[],hits=[];
const hp={};
for (const id of e.PLAYABLE_DEITY_IDS){
 const save=buildSave(e,{formation:[id],treasures:[],scrolls:[]});
 const u=e.createBattleState(e.buildEndlessStage(70),save,1).state.units[0];
 (hp[e.DEITIES[id].role]??=[]).push(e.DEITIES[id].name+u.maxHp);
}
console.log(hp);
for(const level of [50,40,30])
for(const [team,formation] of [
['剑',['laojun','tongtian','donghuang','hongjun','luohou','nuwa']],
['攻',['sun_wukong','tongtian','yang_jian','hongjun','luohou','nuwa']],
['守',['pangu','sha_wujing','laojun','hongjun','nuwa','guanyin']]
]){
const save=buildSave(e,{heroLevel:level,treasureLevel:level*.4,awakenedMode:level===50?"all":"none",formation,treasures:['qian_kun_ding','zi_jin_gourd','jade_disc_fate','chaos_bell'],scrolls:['array_liangyi','art_golden_elixir','art_shift_formation','art_divine_focus']});
for(let f=60;f<=79;f++){
const seed=7134411+f*383;
const stage=e.buildEndlessStage(f);
const {state}=e.createBattleState(stage,save,seed);
const sum=(a,k)=>a.reduce((n,u)=>n+k(u),0);
const stats=a=>[sum(a,u=>u.maxHp),sum(a,u=>u.atk),sum(a,u=>e.getEffectiveAtk(state,u))];
const p=state.units.filter(u=>u.team==='player'),q=state.units.filter(u=>u.team==='enemy');
const boss=q.find(u=>u.isBoss).maxHp;
const adds=q.filter(u=>!u.isBoss).map(u=>u.maxHp);
const r=e.simulateFullBattle(stage,save,seed);
rows.push([team,level,f,+ (r.winner==='player'),r.rounds,boss,Math.min(...adds),sum(adds,x=>x)/adds.length,...p.map(u=>u.maxHp)]);
for(const hit of r.state.hits??[])hits.push([team,level,f,...hit]);
}
}
for(const level of [50,40,30]){
 const a=rows.filter(r=>r[1]===level);
 const mean=k=>a.reduce((n,r)=>n+k(r),0)/a.length;
 console.log(level,mean(r=>r[3]),mean(r=>r[4]),mean(r=>r[5]/r[7]),Math.max(...a.map(r=>r[5]/r[6])));
 for(const kind of ['basic','ultimate']){
 const h=hits.filter(r=>r[1]===level&&r[3]===kind);
 const stats=i=>{
 const v=h.map(r=>r[i]).sort((a,b)=>a-b);
 return [v[Math.floor(v.length/2)],v.filter(n=>n>=10000).length];};
 console.log(kind,h.length,stats(4),stats(5));
 }
}
const label=process.argv[2];
if(label)writeFileSync('docs/'+label+'.json',JSON.stringify({hp,rows,hits}));
