import {build} from 'esbuild';
import {buildSave} from './v61_sim/helpers.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
const b=await build({stdin:{contents:"export * from './scripts/v61_sim/engine_exports'; export {getEffectiveAtk} from './src/engine/battleEngine'",resolveDir:process.cwd()},plugins:[{name:'count',setup(b){
  b.onLoad({filter:/battleEngine\.ts$/},({path})=>{
    const src=readFileSync(path,'utf8');
    const needle='      executeArenaRound(state);';
    if(src.split(needle).length!==2)throw Error('Check simulation loop');
    return {loader:'ts',contents:src.replace(needle,`
      for (const ev of executeArenaRound(state)) if(ev.type==='cast'){
        const actor=state.units.find(u=>u.uid===ev.casterUid);
        actor.casts=(actor.casts||0)+1;
      }`)};
  });
}}],bundle:true,format:'esm',platform:'node',write:false});
const e=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].contents).toString('base64'));
const rows=[];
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
const row=[team,level,f,...stats(p),...stats(q),...stats(q.filter(u=>u.isBoss)),...stats(p.filter(u=>u.deityId==='tongtian'))];
for(const mode of ['base','hpMult','atkMult']){
const t=structuredClone(stage);
if(mode!=='base')for(const u of t.enemies)u[mode]*=.75;
const r=e.simulateFullBattle(t,save,seed);
row.push(+ (r.winner==='player'),r.rounds);
if(mode==='base')for(const side of ['player','enemy']){
const a=r.state.units.filter(u=>u.team===side);
row.push(sum(a,u=>u.statsDealt),sum(a,u=>u.statsHealed),sum(a,u=>+u.alive),sum(a,u=>u.casts||0),sum(a,u=>u.statsTaken));
}
}
rows.push(row);
}
console.log(team,rows.length);
}
writeFileSync('docs/endless60.csv',['team,level,floor,pHP,pAtk,pEff,eHP,eAtk,eEff,bHP,bAtk,bEff,tHP,tAtk,tEff,win,rounds,pDamage,pHeal,pAlive,pCast,pTaken,eDamage,eHeal,eAlive,eCast,eTaken,hpWin,hpRounds,atkWin,atkRounds',...rows].join('\n')+'\n');
