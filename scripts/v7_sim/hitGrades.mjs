// Sample real player hits at three investment levels. Do not count blocked
// damage, overkill, DoTs, counters or follow-up reactions as a direct hit.
import {build} from 'esbuild';
import {buildSave,resolveStage,REPO_ROOT as root} from '../v61_sim/helpers.mjs';

const {outputFiles}=await build({stdin:{resolveDir:root, contents:`
  export * from './scripts/v61_sim/engine_exports.ts';
  export {tuckCard} from './src/engine/battleEngine.ts';
  export {PLAYS_PER_ROUND} from './src/engine/handRules.ts';
  export * from './src/render/impactScale.ts';
`},bundle:true,write:false,platform:'node',format:'esm',target:'node24'});
const e=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
const groups={};
const samples=[];
function tally(name,grade){
  const r=groups[name]??={hits:0,gold:0,violet:0,prism:0,storm:0};
  r.hits++;r[grade]++;
}
let battles=0;
for(const [lv,stages] of [[1,['1-1','1-2','1-3']],[24,['3-3','4-3','5-3']],[50,[20,50,80]]]){
  for(const [index,id] of e.PLAYABLE_DEITY_IDS.entries()){
    const formation=['nezha','zhu_bajie','yang_jian','yunxiao','baize','sha_wujing'].filter(x=>x!==id).slice(0,5);
    formation.splice(1,0,id);
    const save=buildSave(e,{formation,treasures:[],scrolls:[],heroLevel:lv,awakenedMode:lv===50?'all':'none'});
    for(const stage of stages)for(let seed=3201;seed<3204;seed++){
      const {state}=e.createBattleState(resolveStage(e,stage),save,seed+index);
      const units=new Map(state.units.map(u=>[u.uid,u]));
      let cast;
      function score(events){
        for(const x of events){
          if(x.type==='cast')cast=x;
          if(x.type!=='damage'||x.sourceUid!==cast?.casterUid||x.isDot||x.isCounter||x.isReaction||!x.effective)continue;
          const u=units.get(x.sourceUid),t=units.get(x.targetUid);
          if(u?.team!=='player'||u.deityId!==id||!t)continue;
          const usual=e.impactReference(u,cast.skillKind,t.def);
          if(!usual)throw Error('Missing reference for '+id);
          const ratio=x.effective/usual,wound=x.effective/t.maxHp;
          const grade=e.impactGrade(ratio,wound);
          if(process.argv.includes('--values'))samples.push([lv,id,cast.skillKind,ratio,wound,!!x.crit]);
          tally('lv'+lv,grade);
          if(lv===50)tally(id,grade);
          tally(cast.skillKind,grade);
        }
      }
      let guard=0;
      while(state.phase==='player_planning'&&guard++<e.ROUND_LIMIT){
        while(state.phase==='player_planning'&&state.cardsPlayedThisRound<e.PLAYS_PER_ROUND){
          const {tuckUid,sequence}=e.planAutoTurn(state);
          if(tuckUid){
            const r=e.tuckCard(state,tuckUid);
            if(r.ok){score(r.events);continue}
          }
          if(!sequence[0])break;
          const r=e.playCard(state,sequence[0]);
          if(!r.ok)break;
          score(r.events);
        }
        if(state.phase==='player_planning')score(e.executeArenaRound(state));
      }
      if(!state.winner)throw Error('Incomplete match');
      battles++;
    }
  }
}
console.log(JSON.stringify({battles,groups,samples},null,samples.length?0:2));
