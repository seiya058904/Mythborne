// Restore only pre-rework combat behavior in memory. No save or source edits.
import {build} from 'esbuild';
import {buildSave} from './v61_sim/helpers.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
function legacy(path){
 let s=readFileSync(path,'utf8').replaceAll('\r','');
 const patch=(a,b)=>{assert.ok(s.includes(a),a);s=s.replace(a,b)};
 // advanceDao from 02561a3fa9e54fdd9d016907ad63b4a3ea35ca84.
 s=s.slice(0,s.indexOf('function setDao('))+`function advanceDao(state:BattleState, caster: BattleUnit, allies: BattleUnit[], events: BattleEvent[]) {
  if ((caster.daoStacks ?? 0) >= DAO_LIMIT) return;
  const opening = hasGift(caster, 'hongjun') ? 2 : 0;
  const stacks = caster.daoStacks = (caster.daoStacks ?? opening) + 1;
  for (const u of allies) {
    const bonus = Math.round(baseVitality(u) * .08 * stacks);
    const gain = bonus - (u.daoVitality ?? 0);
    if (gain <= 0) continue;
    u.daoStacks = stacks;
    u.daoVitality = bonus;
    u.maxHp += gain;
    if (u.alive) u.hp += Math.round(gain * recoveryFactor(state.round));
    emitStatus(u, events, 'regen', u === caster ? '天道·' + stacks + '层' : '', false, undefined, u.hp);
  }
}
`+s.slice(s.indexOf('// Keep the original defensive grants'));
 patch("unit.deityId === 'hongjun' ? DAO_REALMS[unit.daoStacks-1].attack / 100 : DAO_ALLY_ATK * unit.daoStacks","(unit.deityId === 'hongjun' ? .15 : DAO_ALLY_ATK) * unit.daoStacks");
 patch("(source?.deityId === 'hongjun' && source.daoStacks === 2 ? 1.10 : 1)",'1');
 patch("const realm = source?.deityId === 'hongjun' && !opts.isDot ? source.daoStacks ?? 1 : 1;","const realm = 1;");
 patch('loseRealm(state,target,effective,events);','');
 patch('for (const u of struck) loseRealm(state,u,1,events);','');
 patch('setDao(state,caster,Math.min(DAO_LIMIT,(caster.daoStacks ?? opening)+1),events);','advanceDao(state,caster,state.units.filter(u=>u.team===side),events);');
 patch("!(actor.deityId === 'hongjun' && actor.daoStacks === DAO_LIMIT) && evadeStrike","evadeStrike");
 patch('ignoreShield: skill.ignoreShield || sunArrow || !!contract',"ignoreShield: skill.ignoreShield || sunArrow || (awakened==='hongjun' && actor.daoStacks===DAO_LIMIT) || !!contract");
 patch('const perHitRaw = (currentAtk * power','const perHitRaw = (strikeAtk * power');
 return {loader:'ts',contents:s};
}
async function bundle(before){
 const b=await build({stdin:{contents:"export * from './scripts/v61_sim/engine_exports';export {tuckCard} from './src/engine/battleEngine';export {PLAYS_PER_ROUND} from './src/engine/handRules'",resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',write:false,
 plugins:before?[{name:'legacy',setup(b){b.onLoad({filter:/battleEngine\.ts$/},a=>legacy(a.path))}}]:[]});
 return import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].contents).toString('base64'));
}
const engines=await Promise.all([bundle(true),bundle(false)]);
const rows=[];
for(const tank of ['pangu','donghuang','ao_bing'])for(let n=0;n<24;n++)for(const rear of [false,true])for(const [version,e] of engines.entries()){
 const floor=[66,74,176,238,333,401][n%6]+Math.floor(n/6)*3;
 const formation=['nuwa',tank,'hongjun','yuanshi','laojun','luohou'];
 if(rear)[formation[2],formation[4]]=[formation[4],formation[2]];
 const save=buildSave(e,{formation,treasures:['kaiti_axe','annihilation_mill','jade_disc_fate','chaos_bell'],scrolls:['art_divine_focus','art_battle_drum','array_jiuqu','art_weak_curse']});
 const seed=771240313+n*1009;
 const {state}=e.createBattleState(e.buildEndlessStage(floor),save,seed);
 const hero=state.units.find(u=>u.deityId==='hongjun'&&u.team==='player');
 let tier=hero.daoStacks,peak=0,casts=0,drops=0,rounds=0,full=0;
 while(state.phase!=='finished'){
  if(state.round>100)throw Error('round limit');
  if(hero.alive){rounds++;if(hero.daoStacks===5)full++}
  while(state.phase==='player_planning'&&state.cardsPlayedThisRound<e.PLAYS_PER_ROUND){
   const {tuckUid,sequence}=e.planAutoTurn(state);
   if(tuckUid&&e.tuckCard(state,tuckUid).ok)continue;
   if(!sequence[0]||!e.playCard(state,sequence[0]).ok)break;
  }
  if(state.phase==='player_planning')for(const ev of e.executeArenaRound(state)){
   if(ev.type==='status'&&ev.targetUid===hero.uid&&ev.daoStacksAfter){
    if(tier>ev.daoStacksAfter)drops++;
    tier=ev.daoStacksAfter;
   }
   if(ev.type==='cast'&&ev.casterUid===hero.uid){casts++;if(tier===5)peak++}
  }
 }
 rows.push({tank,n,floor,seed,version,rear,peak,casts,drops,full,rounds,round:state.round,win:+(state.winner==='player'),damage:hero.statsDealt,assist:hero.statsAssist??0,heal:hero.statsHealed,shield:hero.statsShielded,survived:+hero.alive});
}
writeFileSync('docs/final-dao.json',JSON.stringify(rows));
