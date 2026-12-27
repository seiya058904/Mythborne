import {build} from 'esbuild';
import {mulberry32} from './v61_sim/helpers.mjs';
import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync} from 'node:fs';
const modules=['engine/saveManager','engine/progression','engine/growth','engine/loadout','engine/campaignPlan','engine/battleEngine','engine/trials','engine/power','data/campaign','data/packs','data/treasures','data/recommendedLineups'];
const b=await build({stdin:{contents:modules.map(m=>"export * from './src/"+m+".ts'").join(';'),resolveDir:process.cwd()},platform:'node',format:'esm',bundle:true,write:false});
const e=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].contents).toString('base64'));
const [label='first',count='2',start='71000']=process.argv.slice(2);
const dest='output/judgment/'+label;
mkdirSync(dest,{recursive:true});
function journey(seed,style){
  const storage=new Map();
  globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
  const s=e.createFreshSave(0),rng=mulberry32(seed),combat=mulberry32(seed+16777619);
  assert.equal(s.formation.filter(Boolean).length,5);
  assert(e.saveSlot(s));
  const games=[],draws=[],awaken=[],changes=[];
  const strategic=style==='strategy', casual=style==='casual';
  function draw(kind,tier){
    const isHero=kind==='hero',before=s.jade;
    const r=(isHero?e.openBoosterPack:e.openTreasureVault)(s,tier,rng);
    assert(r.ok,r.msg);
    draws.push([games.length,tier,before-s.jade,r.pulls.map(x=>x.deityId??x.treasureId),r.source??0]);
  }
  function prepare(st,losses){
    if(!games.length)return;
    const light=style==='light'||style==='sparse';
    if(light && games.length!==1 && games.length%5 && !losses)return;
    for(const [k,packs] of [['hero',s.freePacks],['relic',s.freeTreasurePacks]])
      for(const [tier,n] of Object.entries(packs)){
        if(style==='sparse'&&tier!== (k==='hero'?'primordial':'chaos_vault'))continue;
        for(let i=0;i<(light?Math.min(n,1):n);i++)draw(k,tier);
      }
    const tier=casual?'epic':'primordial';
    const limit=light?0:casual?1:strategic?4:2;
    for(let i=0;i<limit;i++){
      if(strategic && Object.keys(s.treasures).length<16 && s.jade>=480 && i===1) draw('relic','chaos_vault');
      else if(s.jade>=e.PACK_TIERS[tier].costJade && (Object.keys(s.roster).length<32 || s.daoSource<15))draw('hero',tier);
      else break;
    }
    if(games.length===1||losses||games.length%(light?15:strategic?4:casual?12:8)===0){
      const mode=strategic||losses?'stage_counter':'best_owned';
      const choice=e.recommendLineups(s,st,mode)[0].playable;
      if(JSON.stringify(s.formation)!==JSON.stringify(choice.formation))changes.push([games.length,choice.formation]);
      e.applyLineup(s,choice);
    }
    if(process.env.TRAIN){
      const plan=e.teamTraining(s);
      if(plan&&(!plan.reserves||losses||strategic||games.length%(light?15:12)===0)){
        assert(e.trainTeam(s,plan,e.saveSlot));
      }
    }else{
      const slots=[...s.formation.filter(Boolean).map(id=>['deity',id,s.roster[id],1]),
        ...s.equippedTreasures.filter(Boolean).map(id=>['treasure',id,s.treasures[id],2.5])];
      while(true){
        const item=slots.filter(([k,id,u])=>u.level<e.growthCap(k)&&e.growthCost(k,u.level,id)<=s.gold)
          .sort((a,b)=>a[2].level*a[3]-b[2].level*b[3])[0];
        if(!item)break;
        assert(e.advanceGrowth(s,item[0],item[1],1));
      }
    }
    for(const id of s.formation.filter(Boolean)){
      if(e.trialStatus(s,id).state==='ready'){
        const before=s.daoSource;
        assert(e.ascend(s,id,e.saveSlot));
        awaken.push([games.length,id,before-s.daoSource]);
      }
    }
    assert(e.saveSlot(s));
  }
  let losses=0,repeat=false;
  while(s.endlessFloor<=110 && games.length<225){
    const goal=e.nextStage(s);
    const st=repeat?e.accessibleStages(s).filter(x=>s.clearedStages.includes(x.id)).at(-1):goal;
    if(!st)break;
    prepare(st,losses);
    const battleSeed=Math.floor(combat()*2**(process.env.SEED31?31:32));
    const {winner,rounds,avgHpPct,state}=e.simulateFullBattle(st,s,battleSeed);
    s.totalBattles++;
    const win=winner==='player';
    const reward=win?e.claimBattleVictory(s,st,st.id+'_'+games.length+'_'+battleSeed):null;
    assert(!reward||reward.firstClear===!repeat);
    games.push({id:st.id,battleSeed,win,repeat,rounds,avgHpPct,cards:state.totalCardsPlayed,reward,
      power:e.formationPower(s).total,gold:s.gold,jade:s.jade,source:s.daoSource,heroes:Object.keys(s.roster).length,
      relics:Object.keys(s.treasures).length,scrolls:s.unlockedScrolls.length,formation:[...s.formation],levels:s.formation.map(id=>s.roster[id]?.level??0),
      treasures:[...s.equippedTreasures],deck:[...s.deckScrolls]});
    if(!repeat)losses=win?0:losses+1;
    if(losses>=10)break;
    repeat=!repeat&&losses>0&&losses%2===0;
  }
  const row={seed,style,floor:s.endlessFloor-1,draws,awaken,changes,games};
  writeFileSync(dest+'/'+style+seed+'.json',JSON.stringify(row),{flag:'wx'});
  console.log(seed,style,row.floor,games.length,games.filter(x=>!x.win).map(x=>x.id).join(','),awaken.length,s.gold,s.jade);
}
try{for(let i=0;i<Number(count);i++)for(const style of (process.env.SPARSE?['sparse']:process.env.LIGHT?['light']:['casual','balanced','strategy']))journey(Number(start)+i*7919,style)}
catch(err){console.error(err.message,err.stack.split('\n').filter(x=>!x.includes('base64')).slice(0,5));process.exitCode=1}
