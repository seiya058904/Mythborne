// Single-threaded, paired evaluation. Change just capacity, exchange or the
// natural refill ceiling against the same in-memory snapshot of the live engine.
import { build, version } from 'esbuild';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO_ROOT as root, buildSave, resolveStage, mulberry32 } from '../v61_sim/helpers.mjs';

const [tag, repeats='6']=process.argv.slice(2);
if(!/^[a-z0-9_-]+$/.test(tag??'') || !/^[1-9]\d?$/.test(repeats))throw Error('node scripts/v7_sim/hand.mjs TAG [1..99]');
const dir=resolve(root,'output/v7/hand-'+tag);
mkdirSync(resolve(dir,'..'),{recursive:true});
mkdirSync(dir);
const out=(file,x)=>writeFileSync(resolve(dir,file+'.json'),JSON.stringify(x,null,2),{flag:'wx'});
const hash=x=>createHash('sha256').update(x).digest('hex');
const files={},snapshot={};
const engines={};
for(const cap of [4,3,'refill2','prior']){
  const body=(await build({
    stdin:{contents:"export * from './scripts/v61_sim/engine_exports'; export {tuckCard} from './src/engine/battleEngine';",resolveDir:root,loader:'ts'},
    bundle:true,format:'esm',platform:'node',target:'node24',write:false,
    plugins:[{name:'freeze-engine',setup(b){b.onLoad({filter:/\.ts$/},({path})=>{
      const key=relative(root,path).replaceAll('\\','/');
      let contents=files[key]??=readFileSync(path,'utf8');
      snapshot[key]=hash(contents);
      if(cap==='prior'){
        if(key==='src/engine/autoPlanner.ts'){
          const cost='(.22 + deferredUltimate(s, u))';
          if(!contents.includes(cost))throw Error('Unexpected opportunity cost baseline');
          contents=contents.replace(cost,'.22');
        }
      }else if(cap==='refill2'){
        if(key==='src/engine/battleEngine.ts'){
          const call=': HAND_LIMIT - state.hand.length, events);';
          if(!contents.includes(call))throw Error('Unexpected refill baseline');
          contents=contents.replace(call,': Math.min(2, HAND_LIMIT - state.hand.length), events);');
        }
        if(key==='src/engine/autoPlanner.ts'){
          contents=contents.replace('Math.min(nextAvailable, Math.max','Math.min(2, nextAvailable, Math.max')
            .replace('Math.min(nextAvailable - draw, slots - draw)','Math.min(2, nextAvailable - draw, slots - draw)');
        }
      }else if(key==='src/engine/handRules.ts') {
        if(!contents.includes('const HAND_LIMIT = 4;'))throw Error('Unexpected capacity baseline');
        contents=contents.replace('const HAND_LIMIT = 4;', 'const HAND_LIMIT = '+cap+';');
      }
      return {contents,loader:'ts'};
    })}}]
  })).outputFiles[0].contents;
  const file=resolve(dir,'engine'+cap+'.mjs');
  writeFileSync(file,body,{flag:'wx'});
  engines[cap]=await import(pathToFileURL(file));
}
out('snapshot',{node:process.version,esbuild:version,snapshot});
const teams=[
  ['pangu sun_wukong ao_bing hou_yi yang_jian baize','kaiti_axe chaos_bell qian_kun_ding xuanyuan_sword'],
  ['yuanshi wen_zhong yunxiao tieshan hong_haier tongtian','annihilation_mill chaos_green_lotus zi_jin_gourd dinghai_pearls'],
  ['zhu_bajie sun_wukong sha_wujing yang_jian nuwa tang_sanzang','fantian_yin kaiti_axe chaos_bell jade_disc_fate'],
  ['yunxiao wen_zhong zhao_gongming tongtian yuanshi laojun','chaos_green_lotus annihilation_mill zhuxian_sword_map luo_shu_hetu'],
  ['ao_bing nezha xingtian fuxi jiang_ziya guanyin','qian_kun_ding xuanyuan_sword taiji_scroll jade_disc_fate'],
  ['zhao_gongming yunxiao wen_zhong shen_gongbao baize laojun','annihilation_mill chaos_green_lotus jade_disc_fate luo_shu_hetu'],
  ['niu_mowang nezha zhao_gongming tieshan hong_haier jiang_ziya','feng_huo_banner chaos_green_lotus jade_disc_fate chaos_bell'],
  ['zhu_bajie ao_bing sha_wujing leizhenzi yunxiao baize','fantian_yin qian_kun_ding dinghai_pearls luo_shu_hetu'],
];
const books=[
  'art_spirit_breath art_divine_focus guard_tishen array_bagua',
  'art_shift_formation art_battle_drum art_aegis_bell guard_jinguang',
  'art_spirit_breath art_break_array array_wuxing guard_dinghai',
  'art_weak_curse art_golden_elixir array_liangyi guard_qingxin',
];
const stages=[['3-3',14],['5-3',27],[23,40],[43,50],[58,50],[71,50],[84,50],[97,50]];
const cases=[];
const rng=mulberry32(773219);
for(let rep=0;rep<+repeats;rep++)for(const [team,[heroes,relics]] of teams.entries())for(const [i,[stage,heroLevel]] of stages.entries()){
  const formation=heroes.split(' '),treasures=relics.split(' '),scrolls=books[(rep+i+team)%books.length].split(' ');
  const save={formation,treasures,scrolls,heroLevel,treasureLevel:Math.floor(heroLevel*.4),awakenedMode:heroLevel===50?'all':heroLevel>=30?'eligible':'none'};
  cases.push({stage,team,save,seed:Math.floor(rng()*1e9)});
}
out('cases',cases);
const summary={};
function run(e,cap,swap,task,verify){
  const stage=resolveStage(e,task.stage), save=buildSave(e,task.save);
  if(save.deckScrolls.some(x=>!e.SECRET_SCROLLS[x]))throw Error('Unknown scroll '+save.deckScrolls);
  const {state:s}=e.createBattleState(stage,save,task.seed);
  if(s.hand.length!==cap)throw Error('Wrong opening hand');
  const stats={wins:0,timeouts:0,rounds:0,alive:0,plays:0,passes:0,blocked:0,full:0,exchanges:0,playedSwap:0,guard:0,
    draws:0,requested:0,empty:0,freshPlayed:0,chain:0,chainUsed:0,cycle:0,guardPlayed:0,spirit:0,spent:0};
  const shown=new Set(),used=new Set();
  const sources={};
  let guard=0;
  while(s.phase==='player_planning'){
    if(++guard>(e.SIMULATION_ROUND_GUARD??e.ROUND_LIMIT))throw Error('Unresolved hand simulation: '+task.seed);
    const played=new Set(),fresh=new Map(),pending=[];
    let swapped,refund=false;
    for(const c of s.hand)shown.add(c.uid);
    while(s.phase==='player_planning'&&s.cardsPlayedThisRound<3){
      const {sequence:[uid],tuckUid}=e.planAutoTurn(s);
      if(swap&&tuckUid){
        if(swapped||!e.tuckCard(s,tuckUid).ok)throw Error('Invalid exchange');
        swapped=s.hand.at(-1).uid; shown.add(swapped);stats.exchanges++;
        continue;
      }
      if(!uid)break;
      const c=s.hand.find(x=>x.uid===uid);
      const spirit=s.spirit;
      if(!c||c.sealed||played.has(uid)||spirit<c.cost)throw Error('Illegal card');
      if(refund&&spirit===c.cost){stats.chainUsed++;refund=false;}
      played.add(uid);used.add(uid);
      const linked=e.earnsDuoRefund(s,c);
      const tri=s.round===1&&s.resonance.pattern==='2-1-1'&&!s.roundTriggerCounts.spiritRefunded&&c.cost>0;
      const a=e.SECRET_SCROLLS[c.sourceId]?.artEffect;
      const requested=a?.kind==='spirit_draw'?(a.secondaryValue??1):(e.TREASURES[c.sourceId]?.active.drawCards??0);
      if(requested){
        const available=s.drawPile.length+Math.max(0,s.discardPile.length-s.reusablePlayedUidsThisRound.length);
        const count=Math.min(requested,Math.max(0,available-pending.length));
        stats.requested+=requested;stats.empty+=requested-count;
        for(let i=0;i<count;i++)pending.push(c.sourceId);
      }
      const res=e.playCard(s,uid);
      if(!res.ok||s.hand.length>cap||s.cardsPlayedThisRound>3)throw Error('Budget failure');
      if(linked||tri){stats.chain++;refund=true;}
      if(c.reusable)stats.cycle++;
      if(c.category==='guardian')stats.guardPlayed++;
      if(uid===swapped)stats.playedSwap++;
      if(fresh.has(uid)){
        stats.freshPlayed++;
        const key='spent_from_'+fresh.get(uid);
        sources[key]=(sources[key]??0)+1;
      }
      for(const ev of res.events)if(ev.type==='card_drawn')for(const card of ev.cards){
        const source=pending.shift();
        if(!source)throw Error('Unaccounted draw');
        const key='drawn_by_'+source;
        sources[key]=(sources[key]??0)+1;
        stats.draws++;fresh.set(card.uid,source);shown.add(card.uid);
      }
      stats.plays++;stats.spent+=c.cost;
      sources[c.sourceId]=(sources[c.sourceId]??0)+1;
    }
    stats.full+=Number(played.size===3);
    stats.passes+=Number(!played.size);
    stats.blocked+=Number(!played.size&&!s.hand.some(c=>e.previewCardPlay(s,c.uid).playable));
    stats.spirit+=s.spirit;
    if(s.phase!=='player_planning')break;
    e.executeArenaRound(s);
    if(s.hand.some(c=>c.sealed)||s.hand.length>cap)throw Error('Dead or excess card');
    const piles=[...s.hand,...s.drawPile,...s.discardPile,...s.exhaustPile,...s.sealedPile];
    if(new Set(piles.map(c=>c.uid)).size!==14||piles.length!==14)throw Error('Duplicated or lost card');
  }
  if(s.phase!=='finished'||!s.winner)throw Error('Missing battle result: '+task.seed);
  if(verify&&swap){
    const ref=e.simulateFullBattle(stage,buildSave(e,task.save),task.seed);
    if(ref.winner!==s.winner||ref.rounds!==s.round||ref.state.totalCardsPlayed!==s.totalCardsPlayed)throw Error('Headless mismatch');
  }
  stats.guard=s.totalGuardiansTriggered;stats.rounds=s.round;stats.wins=Number(s.winner==='player');
  stats.alive=s.units.filter(u=>u.alive&&u.team==='player').length;
  stats.timeouts=Number(!stats.wins&&stats.rounds===e.ROUND_LIMIT&&stats.alive>0);
  stats.shown=shown.size;stats.used=used.size;
  return {pattern:s.resonance.pattern,stats,sources};
}
for(const [id,cap,swap,key=cap] of [['four',4,true],['three',3,true],['hold',4,false],['refill2',4,true,'refill2']]){
  const start=performance.now(),groups={},rows=[];
  for(const [index,task] of cases.entries()){
    const {pattern,stats,sources}=run(engines[key],cap,swap,task,index<8);
    for(const tag of ['all',pattern,'stage-'+task.stage,'team-'+task.team]){
      const group=groups[tag]??={n:0};
      group.n++;
      for(const [k,v] of Object.entries(stats))group[k]=(group[k]??0)+v;
      for(const [k,v] of Object.entries(sources))group[k]=(group[k]??0)+v;
    }
    rows.push(stats);
  }
  out(id,{groups,rows});
  summary[id]=groups.all;
  console.log(id,Math.round((performance.now()-start)/1000)+'s',groups.all);
}
out('summary',summary);
