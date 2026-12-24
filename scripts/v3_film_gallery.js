/** Generate a full collection QA save from the v3_film_cast.js starting party.
 * All cards are owned by fixture. The core three earned their trial in simulation.
 * Level changes below are applied through real game costs before seeding its purse. */
import { readFileSync,writeFileSync } from 'node:fs';
import { PLAYABLE_DEITY_IDS } from '../src/data/deities';
import { ALL_TREASURE_IDS } from '../src/data/treasures';
import { ALL_SCROLL_IDS } from '../src/data/scrolls';
import { advanceGrowth } from '../src/engine/progression';
const cast=process.env.MYTHBORNE_CAST || 'casting-v3';
if (!/^[A-Za-z0-9_-]+$/.test(cast)) throw Error('Invalid fixture name');
const folder='output/v3/films/'+cast;
const account=JSON.parse(readFileSync(folder+'/cast.json','utf-8')).save;
account.gold=400000;
account.jade=15168;
for(const [i,id] of PLAYABLE_DEITY_IDS.entries()){
 if(!account.roster[id]) account.roster[id]={id,level:1,stars:1,realm:0,skillLv:1};
 const n=account.roster[id].level;
 const level=id==='yunxiao'?19:1+(i*11+7)%43;
 if(n<level&&!advanceGrowth(account,'deity',id,level-n))throw Error('deity '+id);
}
for(const [i,id] of ALL_TREASURE_IDS.entries()){
 if(!account.treasures[id]) account.treasures[id]={id,level:1,refine:1};
 const n=account.treasures[id].level;
 const level=id==='jade_disc_fate'?14:1+(i*7+3)%20;
 if(n<level&&!advanceGrowth(account,'treasure',id,level-n))throw Error('relic '+id);
}
account.unlockedScrolls=ALL_SCROLL_IDS;
account.playerName='东海云游仙主';
account.gold=17500;
writeFileSync(folder+'/gallery.json',JSON.stringify(account,null,2),{flag:'wx'});
console.log(PLAYABLE_DEITY_IDS.length,ALL_TREASURE_IDS.length,ALL_SCROLL_IDS.length);