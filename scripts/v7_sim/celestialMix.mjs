// After: node scripts/v7_sim/zenith.mjs mixedS mixed 2 4 celestial
// Run: node scripts/v7_sim/celestialMix.mjs mixedS
import { readFileSync,readdirSync,writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { REPO_ROOT } from '../v61_sim/helpers.mjs';

const tag=process.argv[2];
if(!/^mixed\w+$/.test(tag??''))throw Error('Expected mixed run name');
const dir=resolve(REPO_ROOT,'output/v7/celestial',tag);
const read=x=>JSON.parse(readFileSync(resolve(dir,x),'utf8'));
const {specs,cases}=read('cases.json'),snapshot=read('snapshot.json'),done=read('done.json');
const rows=readdirSync(dir).filter(f=>f.startsWith('batch-')).flatMap(read).map(r=>({...r,...specs[r.key]}));
if(rows.length!==done.rows||rows.length!==specs.length*cases[0][3].length*Number(snapshot.times))throw Error('Incomplete output');
const sum=(a,f)=>a.reduce((n,x)=>n+f(x),0);
const mean=(a,f)=>a.length?+(sum(a,f)/a.length).toFixed(2):null;
const key=r=>[r.context,r.stage,r.seed].join('/');
for(const list of Object.values(Object.groupBy(rows,key))){
  const expected=list[0].group==='open'?14:7;
  if(list.length!==expected||new Set(list.map(x=>x.id)).size!==expected)throw Error('Unbalanced sample');
  const clear=list.map(t=>t.formation.map(y=>t.id===y?'*':y).join(','));
  if(new Set(clear).size!==1)throw Error('Slot changed');
  const durations=list.map(r=>r.rounds).sort((a,b)=>a-b);
  const median=(durations[Math.floor((expected-1)/2)]+durations[Math.floor(expected/2)])/2;
  for(const row of list)row.duration=median<=8?'short':median<=16?'middle':'long';
}
const grouped=(a,f,g)=>Object.fromEntries(Object.entries(Object.groupBy(a,f)).map(([k,x])=>[k,g(x)]));
function table(a){
  const byId=Object.groupBy(a,x=>x.id);
  const leader=new Map(byId.hongjun.map(r=>[key(r),r]));
  return Object.entries(byId).map(([id,g])=>{
    const m=f=>mean(g,f),rate=f=>+(sum(g,f)/sum(g,r=>r.rounds)).toFixed(2);
    const won=g.filter(r=>r.win);
    return {id,n:g.length,wins:won.length,winPct:m(r=>100*r.win),timeout:sum(g,r=>r.timeout),
      onlyHero:sum(g,r=>r.win&&!leader.get(key(r)).win?1:0),
      onlyHongjun:sum(g,r=>!r.win&&leader.get(key(r)).win?1:0),
      rounds:m(r=>r.rounds),winRounds:mean(won,r=>r.rounds),alive:m(r=>r.alive),hp:m(r=>r.avgHpPct),enemyHp:m(r=>r.enemyHp),
      ragePerRound:rate(r=>r.rage),ultsPerRound:rate(r=>r.ult),first4Ults:m(r=>r.openingUlt),first4HpRemoved:m(r=>r.openingHp),
      teamHpRemoved:m(r=>r.hpLoss),teamDmgPerRound:rate(r=>r.hpLoss),heroDmg:m(r=>r.hero.dealt),teamOtherDmg:m(r=>r.allies.dealt),
      heroAssist:m(r=>r.hero.assist),heroHeal:m(r=>r.hero.healed),heroShield:m(r=>r.hero.shielded),
      allyHeal:m(r=>r.allies.healed),meanTeamMaxHp:m(r=>r.allies.hp)};
  }).sort((a,b)=>b.wins-a.wins||a.id.localeCompare(b.id));
}
const pressure=x=>x.stage<60?'low':x.stage<=80?'high':'extreme';
const report={tag,done,sample:snapshot.sample,bundle:snapshot.bundle,cases,
  note:['六个固定底盘覆盖全部六个站位，14人同位互换；另两组精英队只换7名辅助，单独统计。',
    '每组战斗均通过正式自动和逐招回放两次执行，检查双方胜负、轮数、单位状态完全一致。重复执行不重复计场。',
    '短中长按同底盘、同层、同种子所有人的对局轮数中位数分组，≤8、9–16、>16，避免只挑某人速胜的样本。',
    '回怒按全队实际正向事件计，不含溢出。每轮回怒与绝技数按该组总轮数加权。助攻已计入伤害，不可再加。',
    '队伍实际扣血以敌方失血计，不计盾与溢出。个人伤害含削盾。onlyHero 表示仅该将获胜，onlyHongjun 表示仅鸿钧获胜。',
    '主指标为胜场，其他指标用于解释结果。不跨阵容加权合成目标名次。'],
  ...grouped(rows,r=>r.group,a=>({overall:table(a),byDuration:grouped(a,r=>r.duration,table),
    byFloor:grouped(a,pressure,table),byTeam:grouped(a,r=>r.context,table),bySeed:grouped(a,r=>r.rep,table)}))};
writeFileSync(resolve(dir,'comparison.json'),JSON.stringify(report,null,2),{flag:'wx'});
for(const set of [report.open,report.elite])console.log(set.overall.map(x=>x.id+' '+x.wins+'/'+x.n).join(' '));
