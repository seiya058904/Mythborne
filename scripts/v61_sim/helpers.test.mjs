import { describe, expect, it } from 'vitest';
import * as engine from './engine_exports.ts';
import { buildSave } from './helpers.mjs';

const team = { formation:['yang_jian','pangu','nuwa'], treasures:[], scrolls:[] };

describe('研究存档的证道门槛和组合收益', () => {
  it('uses the selected battle engine for every eligible hero at both sides of each threshold', () => {
    for (const heroLevel of [29, 30, 39, 40, 44, 45, 49, 50]) {
      const save = buildSave(engine, {...team, heroLevel, awakenedMode:'eligible'});
      for (const id of engine.PLAYABLE_DEITY_IDS)
        expect(save.roster[id].awakened, id + heroLevel).toBe(heroLevel >= engine.trialStatus(save, id).level);
    }
    const {roster} = buildSave(engine, {...team, heroLevel:45, customHeroLevels:{luohou:49}, awakenedMode:'eligible'});
    expect([roster.xifang,roster.hongjun,roster.luohou].map(o=>o.awakened)).toEqual([true,false,false]);
  });
  it('preserves legacy rank checks and explicit form overrides', () => {
    const legacy = {...engine, trialStatus:undefined, PLAYABLE_DEITY_IDS:['pangu','sun_wukong']};
    const options = {...team, heroLevel:45, awakenedMode:'eligible'};
    const {roster} = buildSave(legacy, options);
    expect(roster.pangu.awakened).toBe(true);
    expect(roster.sun_wukong.awakened).toBe(false);
    expect(buildSave(engine,{...options,awakenedMode:'all'}).roster.luohou.awakened).toBe(true);
    expect(buildSave(engine,{...options,awakenedMode:'none'}).roster.pangu.awakened).toBe(false);
  });
  it('attributes Nuwa’s creation bond to Pangu and bottle conversion to the healed ally', () => {
    const save = buildSave(engine,{...team, treasures:['yu_jing_bottle']});
    const {events,state} = engine.createBattleState(engine.buildEndlessStage(61),save,100);
    const [yang,pangu,nuwa] = team.formation.map(id=>state.units.find(u=>u.team==='player' && u.deityId===id));
    expect(Math.round(yang.maxHp*.08)).toBe(2275);
    const awards=events.filter(e=>e.type==='shield' && (e.sourceUid===nuwa.uid || e.sourceUid==='treasure'));
    expect(awards).toMatchObject([
      {sourceUid:nuwa.uid,targetUid:pangu.uid,amount:2048},
      {sourceUid:'treasure',targetUid:yang.uid,amount:1844},
    ]);
  });
});
