// Run with node_modules/.bin/vite-node scripts/v5_showcase.js.
// A standalone exhibition save. Never touches browser storage.
import { writeFileSync } from 'node:fs';
import { createFreshSave,previewBackup } from '../src/engine/saveManager';
import { applyGrowthRank } from '../src/engine/progression';
import { formationPower } from '../src/engine/power';
import { simulateFullBattle } from '../src/engine/battleEngine';
import { CAMPAIGN_STAGES, buildEndlessStage } from '../src/data/campaign';
import { PLAYABLE_DEITY_IDS } from '../src/data/deities';
import { SECRET_SCROLLS } from '../src/data/scrolls';
import { TREASURES } from '../src/data/treasures';

const save=createFreshSave(1);
const floor=Number(process.env.FLOOR??20);
const clearedStages=[...CAMPAIGN_STAGES.map(s=>s.id),...Array.from({length:floor-1},(_,i)=>'endless-'+(i+1))];
Object.assign(save,{
  playerName:'九霄 · 万象归一',jade:88888,gold:888888,daoSource:99,updatedAt:Date.UTC(2026,11,26),
  clearedStages,endlessFloor:floor,totalBattles:clearedStages.length,totalWins:clearedStages.length,
  unlockedScrolls:Object.keys(SECRET_SCROLLS),presets:[]
});
for(const id of PLAYABLE_DEITY_IDS){
  const o=save.roster[id]={id,level:50,realm:0,skillLv:1,stars:1};
  applyGrowthRank(o);
  if(!['yunxiao','sha_wujing','laojun'].includes(id))o.awakened=true;
}
for(const id of Object.keys(TREASURES))applyGrowthRank(save.treasures[id]={id,level:20,refine:1});
function cast(name,formation,treasures,array){
  const deckScrolls=['art_spirit_breath','art_battle_drum',array,'guard_tishen'];
  save.presets.push({id:'preset_'+(save.presets.length+1),name,formation,treasures,deckScrolls});
}
const thunder=['kaiti_axe','chaos_green_lotus','jade_disc_fate','hongmeng_ruler'];
cast('沧海雷庭',['ao_bing','pangu','sun_wukong','wen_zhong','nuwa','leizhenzi'],thunder,'array_wuxing');
cast('三昧焚天',['nezha','sun_wukong','xingtian','hong_haier','yang_jian','guanyin'],thunder,'array_zhuxian');
cast('四剑贯日',['pangu','niu_mowang','yang_jian','hou_yi','tongtian','fuxi'],['kaiti_axe','annihilation_mill','jade_disc_fate','hongmeng_ruler'],'array_bagua');
cast('道魔同阵',['donghuang','luohou','kunpeng','yuhuang','hongjun','xifang'],['kaiti_axe','annihilation_mill','jade_disc_fate','hongmeng_ruler'],'array_bagua');
for(const {formation,treasures,deckScrolls,name} of save.presets){
  const s=previewBackup(JSON.stringify({...save,formation,equippedTreasures:treasures,deckScrolls}),1,null);
  if(s.deckScrolls.length!==4||s.equippedTreasures.some(x=>!x)||s.formation.some(x=>!x))throw Error(name);
  console.log(name,formationPower(s).total,[19,511,3201].map(seed=>{
    const {winner,rounds,avgHpPct}=simulateFullBattle(buildEndlessStage(floor),s,seed);
    return [winner,rounds,avgHpPct.toFixed(1)];
  }));
  if(formation===save.presets[0].formation&&!process.env.FLOOR)
    writeFileSync('docs/Mythborne-V5-Endgame.json',JSON.stringify(s,null,2)+'\n');
}
