import assert from 'node:assert/strict';
import * as before from '../output/tank/before.mjs';
import * as current from '../output/tank/current.mjs';
import {buildSave} from './v61_sim/helpers.mjs';
import {readFileSync} from 'node:fs';

const groups = label=>JSON.parse(readFileSync('output/tank/'+label+'.json','utf8'));
for(const f of [1,55,60,72,120,200,279,300,350,400,500]){
  assert.deepEqual(current.buildEndlessStage(f),before.buildEndlessStage(f));
}
assert.deepEqual(current.CAMPAIGN_STAGES,before.CAMPAIGN_STAGES);
for (const round of [1,30,31,35,39,40,50]) assert.equal(current.thunderRatio(round),before.thunderRatio(round));
for(const id of current.PLAYABLE_DEITY_IDS){
  for(const level of [1,20,30,40,50])for(const awakened of [false,true]){
    const owned={id,level,realm:4,stars:5,skillLv:5,awakened};
    const a=before.computeDeityStats(owned),b=current.computeDeityStats(owned);
    if(!awakened || current.DEITIES[id].role!=='tank') assert.deepEqual(a,b);
    else {
      assert.ok(b.hp>a.hp && b.atk>a.atk);
      if(level===50) console.log(id,a.hp,b.hp,a.atk,b.atk);
    }
  }
}
for(const label of ['current','extra']){
 const {pairs,out}=groups(label);
 for(const pair of pairs){
  const {a,b,p,q}=pair;
  assert.equal(a.filter(id=>b.includes(id)).length,5);
  assert.ok(Math.abs(q/p-1)<=.02);
  for(const [formation,total] of [[a,p],[b,q]]){
    const save=buildSave(current,{formation,treasures:['qian_kun_ding','zi_jin_gourd','jade_disc_fate','chaos_bell'],scrolls:['array_liangyi','art_golden_elixir','art_shift_formation','art_divine_focus']});
    assert.equal(current.livePower(save).total,total);
    assert.equal(before.livePower(save).total,total);
  }
 }
 const tests=out.filter(r=>r.arm===0);
 const controls=new Set(out.filter(r=>r.arm===1).map(r=>[r.tank,r.k,r.f,r.seed].join()));
 assert.equal(tests.length,controls.size);
 for(const r of tests)assert.ok(controls.has([r.tank,r.k,r.f,r.seed].join()));
 console.log(label,pairs.length,tests.length);
}
