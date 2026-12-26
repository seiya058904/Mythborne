import { expect, it } from 'vitest';
import { ALL_TREASURE_IDS, TREASURES, formatTreasurePassiveValue } from '../../data/treasures';
import { createFreshSave } from '../../engine/saveManager';
import { sheet } from '../catalogue';

it('prints only fixed conditions in prose and the earned percentage in the detail line',()=>{
  const save = createFreshSave(0);
  const fixed: Record<string,string[]> = {
    first_card_refund:['12%'], execute_reaper:['40%'], low_hp_surge:['20%','55%'], chaos_domination:['20%'],
  };
  for(const id of ALL_TREASURE_IDS) {
    const t=TREASURES[id];
    save.treasures[id]={id,level:14,refine:3};
    const passive=sheet(save,'treasure',id).skills[1];
    expect(passive.desc.match(/[\d.]+%/g)??[],id).toEqual(fixed[t.passiveKey]??[]);
    expect(passive.detail,id).toBe(formatTreasurePassiveValue(t,14,3));
  }
  save.treasures.fantian_yin.level=10;
  expect(sheet(save,'treasure','fantian_yin').skills[1].detail).toContain('17.99%');
  expect(sheet(save,'treasure','jade_disc_fate').skills[1].detail).toBe('攻血 +15.42% · 速度 +9.25% · 减伤 6.94%');
});
