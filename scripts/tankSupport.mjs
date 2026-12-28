import * as old from '../output/tank/before.mjs';
import * as live from '../output/tank/current.mjs';
import {buildSave} from './v61_sim/helpers.mjs';
import {writeFileSync} from 'node:fs';
const rows=[];
for(const id of ['shen_gongbao','nezha','yunxiao','baize','tieshan']){
 for(let n=0;n<72;n++){
  const f=[65,100,145,190,230,285][n%6]+Math.floor(n/6)*3;
  const seed=573253+n*309;
  const support=live.DEITIES[id].role==='support';
  const team=Math.floor(n/6)%2 ? ['guanyin','xifang','jiang_ziya','hong_haier','fuxi','wen_zhong'] :
   ['laojun','xifang','nuwa','hong_haier','fuxi','sun_wukong'];
  team[support?2:5]=id;
  for(const e of [old,live]){
   const save=buildSave(e,{formation:team,treasures:['qian_kun_ding','zi_jin_gourd','jade_disc_fate','chaos_bell'],scrolls:['array_liangyi','art_golden_elixir','art_shift_formation','art_divine_focus']});
   const {state,winner,rounds,avgHpPct}=e.simulateFullBattle(e.buildEndlessStage(f),save,seed);
   const u=state.units.find(x=>x.deityId===id&&x.team==='player');
   rows.push({id,n,f,seed,version:e===old?'before':'after',w:+(winner==='player'),round:rounds,h:avgHpPct,shield:u.statsShielded,damage:u.statsDealt});
  }
 }
}
writeFileSync('output/tank/support.json',JSON.stringify(rows));console.log(rows.length);
