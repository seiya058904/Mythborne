// Use the exact rows from rank.mjs, e.g. node scripts/v7_sim/readout.mjs base stageA
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
for(const tag of process.argv.slice(2)){
  const dir=resolve('output/v7/rank-pass',tag);
  const read=file=>JSON.parse(readFileSync(resolve(dir,file),'utf8'));
  const {specs,mode,sample}=read('cases.json'), {rows:n}=read('done.json');
  const roster=Object.fromEntries(read('roster.json').map(c=>[c.id,c]));
  const rows=readdirSync(dir).filter(f=>/^batch-\d+\.json$/.test(f)).flatMap(read);
  if(n!==rows.length)throw Error('Incomplete run '+tag);
  const group=new Map(),empty=new Map();
  const key=(s,row)=>[row.rep,row.stage,row.seed,s.context,s.category].join('/');
  for(const row of rows){
    const s=specs[row.key];
    if(s.choice==='empty'||(mode==='seat'&&!s.b))empty.set(key(s,row),row);
  }
  function append(row,s,category,id,name,power) {
    const k=[row.band,category,id].join('.');
    if(!group.has(k))group.set(k,{band:row.band,category,id,name,power,n:0,wins:0,timeouts:0,wipes:0,rounds:0,damage:0,alive:0,personal:0,assist:0,healed:0,prevented:0,exclusive:0,flips:0,lost:0,deltaRounds:0});
    const g=group.get(k), control=empty.get(key(s,row));
    g.n++;g.wins+=row.win;g.timeouts+=row.timeout;g.wipes+=Number(!row.win&&!row.timeout);
    g.alive+=row.alive;g.rounds+=row.rounds;g.damage+=row.damage;
    g.personal+=row.hero.dealt;g.assist+=row.hero.assist;g.healed+=row.hero.healed;
    g.prevented+=row.hero.guarded;g.exclusive+=row.hero.exclusiveCasts;
    if(control) {
      g.flips+=Number(!control.win&&row.win);g.lost+=Number(control.win&&!row.win);
      g.deltaRounds+=control.rounds-row.rounds;
    }
  }
  for(const row of rows){
    const s=specs[row.key], h=roster[s.id];
    if(s.choice){
      append(row,s,s.category,s.choice,s.name,s.cardPower);
      append(row,s,s.category+'-'+s.context,s.choice,s.name,s.cardPower);
    }else if(mode==='seat'||mode==='pairs'){
      append(row,s,s.context,mode==='seat'?s.a+'-'+s.b:s.id+'+'+s.partner,
        mode==='seat'?s.a+'-'+s.b:h.name+'+'+(roster[s.partner]?.name??s.partner),s.teamPower);
    }else {
      append(row,s,h.role,s.id,h.name,h.power[row.band]);
      append(row,s,h.role+'-'+s.context,s.id,h.name,h.power[row.band]);
    }
  }
  const values=[...group.values()];
  for(const g of values){
    g.net=g.flips-g.lost;
    for(const k of ['alive','rounds','damage','personal','assist','healed','prevented','exclusive','deltaRounds'])
      g[k]=Math.round(g[k]*100/g.n)/100;
  }
  const primary=values.filter(g=>!g.category.includes('-')&&g.band==='awakened');
  primary.sort((a,b)=>a.category.localeCompare(b.category)||b.wins-a.wins||a.rounds-b.rounds);
  console.log(tag,mode,n);
  for(const g of primary) console.log(g.name,g.power,g.wins+'/'+g.n,g.timeouts,g.rounds, g.net||Math.round(g.personal/1000));
  writeFileSync(resolve(dir,'readout.json'),JSON.stringify({tag,mode,n,sample,values},null,2));
}
