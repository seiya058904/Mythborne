// V7.2.1. Use the current engine for every experiment, without old scores.
// MYTH_PEAK_PHASE=seats|gear|refine|validate|gearcheck|repeat|stall|check node scripts/v71_lineups.mjs peak721 <dir>
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const permutations = a => !a.length ? [[]] :
  a.flatMap(x=>permutations(a.filter(y=>y!==x)).map(p=>[x,...p]));
const unique = ts=>[...new Map(ts.map(t=>[JSON.stringify(t),t])).values()];
const course=(start,step,n,seed,span=105)=>Array.from({length:n},(_,i)=>[start+i*step%span,seed+197*i]);
export async function study({compile,items,team,full,play,save,load,wins,score,sample,mulberry32}){
  const bundle=await compile(),e=await import(bundle),pool=items(e);
  const phase=process.env.MYTH_PEAK_PHASE;
  const run=async(key,ts,matches)=>{
    const jobs=unique(ts).map(t=>{
      for(const [k,ids] of Object.entries(t)){
        assert.equal(new Set(ids).size,k==='formation'?6:4);
        assert(ids.every(id=>pool[k].includes(id)));
      }
      const s=full(e,t);
      assert.deepEqual([s.formation,s.equippedTreasures,s.deckScrolls],[t.formation,t.treasures,t.scrolls]);
      return {t,matches,peakStudy:true};
    });
    const out=await play(bundle,jobs);
    save(key,out);
    const sorted=out.slice().sort((a,b)=>score(b)-score(a));
    console.log(key,out.length,wins(sorted[0]),matches.length,JSON.stringify(sorted[0].t));
    return sorted;
  };
  if(phase==='check'){
    const rows=[...load('standard'),...load('extraStandard')];
    const recs=e.recommendLineups(full(e),e.buildEndlessStage(310),'meta_top');
    for(const [i,note] of e.FIELD_NOTES.entries()){
      const rec=recs[i],t=team(note);
      assert.equal(rec.id,'meta_'+note.id);
      assert.deepEqual(rec.playable,{formation:t.formation,equippedTreasures:t.treasures,deckScrolls:t.scrolls});
      const row=rows.find(r=>JSON.stringify(r.t)===JSON.stringify(t));
      assert(row&&row.runs.length===270&&row.runs.every(x=>x[2]<=1000));
      assert.equal(wins({runs:row.runs.slice(0,120)}),note.tour);
      assert.equal(wins(row),note.tour+note.summit);
      console.log(note.name,wins(row));
    }
    return;
  }
  if(phase==='seats'){
    // Preserve the original comparison arms after the in-game list changes.
    const notes=JSON.parse(readFileSync(new URL('../docs/v721/peak-controls.json',import.meta.url),'utf8'));
    const bell=notes[0];
    const tri={...bell,formation:bell.formation.map(x=>x==='donghuang'?'tongtian':x)};
    save('references',{notes,tri});
    save('pool',pool);
    const others=[...notes];
    for(const id of pool.formation)if(!bell.formation.includes(id)&&id!=='tongtian')
      for(let i=0;i<6;i++)others.push({...bell,formation:bell.formation.with(i,id)});
    for(let i=0;i<6;i++)for(let j=0;j<i;j++)
      others.push({...bell,formation:bell.formation.with(i,bell.formation[j]).with(j,bell.formation[i])});
    const layouts=permutations(tri.formation).map(formation=>({...tri,formation}));
    const rows=await run('seats',[...layouts,...others],[[321,1827310001],[357,1827310002],[386,1827310003],[409,1827310004]]);
    const isTri=r=>tri.formation.every(x=>r.t.formation.includes(x));
    const best=rows.filter(isTri);
    const keep=best.slice(0,22);
    for(const r of best)if(!keep.some(k=>k.t.formation.slice(0,3).every(x=>r.t.formation.slice(0,3).includes(x))))keep.push(r);
    await run('frontier',[bell,tri,...keep.map(r=>r.t),...rows.filter(r=>!isTri(r)).slice(0,16).map(r=>r.t)],course(302,43,16,1827320000));
    return;
  }
  const {notes,tri}=load('references'),bell=notes[0];
  const family=t=>[tri,bell].findIndex(ref=>ref.formation.every(x=>t.formation.includes(x)));
  const ranked=(key,f)=>load(key).filter(r=>family(r.t)===f&&!r.runs.some(x=>x[2]>1000))
    .sort((a,b)=>score(b)-score(a)).map(r=>r.t);
  if(phase==='gear'){
    const rng=mulberry32(182733);
    const swap=(t,k)=>pool[k].filter(id=>!t[k].includes(id)).flatMap(id=>
      t[k].map((_,i)=>({...t,[k]:t[k].with(i,id)})));
    const tests=[];
    for(const f of [0,1]){
      const t=ranked('frontier',f)[0]??bell;
      tests.push(t,...swap(t,'treasures'),...swap(t,'scrolls'));
      for(let i=0;i<15;i++)tests.push({...t,treasures:sample(rng,pool.treasures,4),scrolls:sample(rng,pool.scrolls,4)});
    }
    await run('singles',tests,course(309,43,6,1827330000,102));
    const crosses=[];
    for(const f of [0,1,-1]){
      const positions=ranked('frontier',f).slice(0,f===0?6:4);
      if(!positions.length)continue;
      const gear=ranked('singles',f===-1?0:f);
      const sets=k=>unique(gear.map(t=>t[k])).filter(a=>a.join()!==bell[k].join()).slice(0,8);
      const ts=[bell.treasures,...sets('treasures')],ss=[bell.scrolls,...sets('scrolls')];
      for(const t of positions){
        crosses.push(t);
        for(let i=0;i<3;i++)crosses.push({...t,treasures:ts[1+i],scrolls:ss[1+i]});
      }
      // Cross the strongest single replacements and re-mix their winners.
      for(let i=0;i<(f===0?96:f===1?60:32);i++){
        const base=positions[i%positions.length];
        const mix=sets=>i%3===0 ? sample(rng,[...new Set(sets.slice(0,6).flat())],4) : sample(rng,sets,1)[0];
        crosses.push({...base,treasures:mix(ts),scrolls:mix(ss)});
      }
    }
    await run('crosses',crosses,course(294,39,8,1827340000,116));
    const shortlist=[tri,...notes];
    for(const f of [0,1,-1]){
      shortlist.push(...ranked('frontier',f).slice(0,2),...ranked('crosses',f).slice(0,f===0?12:7));
      if(f!==-1)shortlist.push(...ranked('singles',f).slice(0,5));
    }
    await run('shortlist',shortlist,course(291,37,24,1827350000,120));
    return;
  }
  if(phase==='refine'){
    const best=ranked('shortlist',0)[0];
    const rng=mulberry32(182736);
    const paths=Object.groupBy(pool.treasures,id=>e.TREASURES[id].path);
    const mixed=[best];
    for(const primary of Object.keys(paths)){
      const [a,b]=Object.keys(paths).filter(p=>p!==primary);
      for(const shape of [[4,0,0],[3,1,0],[3,0,1],[2,2,0],[2,1,1]]){
        for(let i=0;i<5;i++){
          const treasures=[primary,a,b].flatMap((k,j)=>sample(rng,paths[k],shape[j]));
          mixed.push({...best,treasures});
        }
      }
    }
    // Retest equipment on the best placement, including every four-slot resonance.
    for(const k of ['treasures','scrolls']){
      for(const gear of ranked('singles',0).slice(0,18))mixed.push({...best,[k]:gear[k]});
    }
    await run('resonance',mixed,course(310,41,8,1827360000,101));
    // Repeat all permutations at three floors where initial formation
    // choices separated on the frontier. Use new seeds, never pool into validation.
    const kit=ranked('resonance',0)[0];
    const layouts=permutations(tri.formation).map(formation=>({...kit,formation}));
    await run('reseat',layouts,[[326,1827370000],[345,1827370001],[388,1827370002]]);
    const finalists=[bell,tri];
    for(const f of [0,1,-1])finalists.push(...ranked('shortlist',f).slice(0,f===0?6:4));
    finalists.push(...ranked('resonance',0).slice(0,4),...ranked('reseat',0).slice(0,10));
    // Separate the effect of position from the effect of gear.
    for(const t of finalists.slice(-4))finalists.push({...best,formation:t.formation});
    await run('trials',finalists,course(300,29,32,1827380000,111));
    return;
  }
  const standard=[
    ...Array.from({length:120},(_,i)=>[181+i%60+20*Math.floor(i/60),743120000+i*233]),
    ...Array.from({length:150},(_,i)=>[261+i,743420000+i*17]),
  ];
  const fresh=Array.from({length:450},(_,i)=>[261+i%150,1827490000+241*i]);
  if(phase==='stall'){
    const frozen=load('frozen');
    const matches=Array.from({length:48},(_,i)=>[374,1828100000+i*47]);
    await run('stall',[0,4,5,7].map(i=>frozen[i]),matches);
    return;
  }
  if(phase==='repeat'){
    const frozen=load('frozen');
    // A third course breaks the disagreement between the two Sanqing
    // formations. Include both leaders as fixed comparison arms.
    const matches=Array.from({length:450},(_,i)=>[261+i%150,1827800000+251*i]);
    await run('repeat',[0,4,5,7].map(i=>frozen[i]),matches);
    return;
  }
  if(phase==='gearcheck'){
    const base=load('frozen')[5];
    assert(family(base)===0);
    const variants=['treasures','scrolls'].map(k=>{
      const pick=ranked(k==='treasures'?'equipment':'decider',0).find(t=>t[k].some(id=>!base[k].includes(id)));
      return {...base,[k]:pick[k]};
    });
    save('additional',variants);
    await run('extraStandard',variants,standard);
    await run('extraFresh',variants,fresh);
    return;
  }
  if(phase==='validate'){
    // The extreme resonance screen saturated on losses at six of its
    // eight floors. Retry all kits on a different mix of close contests.
    const anchor=ranked('trials',0)[0];
    const kits=load('resonance').map(r=>({...r.t,formation:anchor.formation}));
    const gear=[...ranked('singles',0).slice(0,12),...ranked('crosses',0).slice(0,14)];
    const moderate=[294,328,333,345,356,365,384,388].map((n,i)=>[n,1827390000+179*i]);
    await run('equipment',[anchor,...kits,...gear.map(t=>({...t,formation:anchor.formation}))],moderate);
    const leaders=ranked('trials',0).slice(0,4);
    const options=ranked('equipment',0).slice(0,6);
    const check=leaders.flatMap(t=>[t,...options.map(g=>({...g,formation:t.formation}))]);
    await run('decider',[tri,...check],course(285,47,28,1827400000,116));
    // Freeze on discovery games, before either evaluation series is available.
    const controls=new Set([...notes,tri].map(t=>JSON.stringify(t)));
    const challengers=[0,1,-1].map(f=>ranked(f===0?'decider':'trials',f).find(t=>!controls.has(JSON.stringify(t))));
    assert(challengers.every(Boolean));
    const teams=unique([...notes,tri,...challengers]);
    const [best]=challengers;
    const fixedKit={...bell,formation:best.formation};
    const frozen=unique([...teams,fixedKit]);
    save('frozen',frozen);
    await run('standard',frozen,standard);
    // Every floor in the difficult band, three independent seeds per floor.
    await run('fresh',unique([bell,tri,...challengers,fixedKit,notes[2]]),fresh);
    return;
  }
  throw Error('unknown phase');
}
