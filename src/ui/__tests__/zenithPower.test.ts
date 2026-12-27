import { describe, expect, it } from 'vitest';
import { createFreshSave } from '../../engine/saveManager';
import { PLAYABLE_DEITY_IDS } from '../../data/deities';
import { ALL_TREASURE_IDS } from '../../data/treasures';
import { ALL_SCROLL_IDS } from '../../data/scrolls';
import { cardPower, formationImpact, formationPower } from '../../engine/power';
import { createBattleState } from '../../engine/battleEngine';
import { CAMPAIGN_STAGES } from '../../data/campaign';
import { FIELD_NOTES } from '../../data/fieldNotes';
import { PEAK_DEITY_POWER } from '../../engine/peakPowerCalibration';
import { growthRank } from '../../engine/progression';
import type { GlEngine } from '../../render/glEngine';
import { deityPowerAxes, partyPreview, powerLedger, squadSeal } from '../powerDisplay';
import { entry } from '../catalogue';
import { fmt } from '../insignia';

const gl = { width: 900 } as GlEngine;
const trained = (id:string) => ({ id, level:50, stars:5, realm:4, skillLv:5, awakened:true });

describe('实战战力展示', () => {
  it('grows toward the same fixed ceiling on both training paths',()=>{
    const s=createFreshSave(0);
    for(const id of PLAYABLE_DEITY_IDS) for(const awakened of [false,true]){
      let previous=0;
      for(let level=1;level<=50;level++){
        const rank=growthRank('deity',level);
        s.roster[id]={id,level,awakened,realm:rank-1,stars:rank,skillLv:rank};
        const total=cardPower(s,'deity',id).total;
        expect(total,id+' '+level).toBeGreaterThan(previous);
        expect(total,id+' '+level).toBeLessThanOrEqual(PEAK_DEITY_POWER[id]);
        previous=total;
      }
    }
  });
  it('uses the fixed design ledger for all 32 max-awakened cards', () => {
    const s = createFreshSave(0);
    expect(Object.keys(PEAK_DEITY_POWER).sort()).toEqual([...PLAYABLE_DEITY_IDS].sort());
    for (const id of PLAYABLE_DEITY_IDS) {
      s.roster[id] = trained(id);
      expect(cardPower(s,'deity',id).total,id).toBe(PEAK_DEITY_POWER[id]);
      expect(entry(s,'deity',id).power,id).toBe(PEAK_DEITY_POWER[id]);
      s.roster[id].awakened = false;
      expect(cardPower(s,'deity',id).total,id).toBeLessThan(PEAK_DEITY_POWER[id]);
    }
  });
  it('shows one reference value for every catalogue entry, including unavailable cards', () => {
    const s = createFreshSave(0);
    s.roster = {};
    for (const [kind, ids] of [['deity', PLAYABLE_DEITY_IDS], ['treasure', ALL_TREASURE_IDS], ['scroll', ALL_SCROLL_IDS]] as const) {
      for (const id of ids) {
        const power = cardPower(s, kind, id).total;
        expect(Number.isSafeInteger(power) && power > 0, id).toBe(true);
        expect(entry(s, kind, id).power, id).toBe(power);
        if (kind === 'deity') expect(deityPowerAxes(s,id).match(/data-axis=/g), id).toHaveLength(5);
      }
    }
    for(const id of ['hongjun','luohou']){
      expect(deityPowerAxes(s,id)).toContain(id==='hongjun'?'每轮叠天道':'队友受疗减弱');
      s.roster[id] = trained(id);
      expect(deityPowerAxes(s,id)).toContain(id==='hongjun'?'满层绝技与专属穿盾':'满血复生');
    }
  });

  it('uses one full-build estimate across the ledger and preview and evaluates only the removed bond', () => {
    const s = createFreshSave(0);
    const ids = ['pangu','luohou','tongtian','laojun','yuanshi','hongjun'];
    for (const id of ids) s.roster[id] = trained(id);
    s.formation = ids;
    const before = structuredClone(s);
    const p = formationImpact(s);
    expect(p.total).toBe(formationPower(s).total);
    expect(p.bonds.map(b => b.id)).toEqual(['sanqing','zixiao','daomo']);
    for (const b of p.bonds) {
      expect(b.delta).toBeGreaterThan(0);
      expect(b.delta).toBe(p.total - formationPower(s,b.id).total);
    }
    const html = powerLedger(s, gl);
    expect(html).toContain(fmt(p.total));
    expect(html).toContain('单独移除');
    expect(html).toContain('紫霄传道');
    expect(squadSeal(s)).toContain(fmt(p.total));
    expect(partyPreview(s,{...s,formation:[...ids.slice(0,-1),null]})).toContain('道魔之争失效');
    expect(s).toEqual(before);
  });

  it('accounts for an eligible array and counts duplicate inventory IDs only once', () => {
    const s = createFreshSave(0);
    s.roster.fuxi = { ...trained('fuxi'), awakened:false };
    s.formation = ['fuxi',null,'fuxi'];
    s.treasures.luo_shu_hetu = { id:'luo_shu_hetu',level:10,refine:3 };
    s.equippedTreasures = ['luo_shu_hetu','luo_shu_hetu',null,null];
    s.deckScrolls = [];
    expect(formationPower(s).inactive).toEqual([{id:'luo_shu_hetu',needs:'array'}]);
    expect(formationImpact(s).items.map(x=>x.id)).toEqual(['fuxi','luo_shu_hetu']);
    s.roster.fuxi.awakened = true;
    expect(formationPower(s).inactive).toEqual([]);
    expect(formationPower({...s,formation:[]}).total).toBe(0);
  });

  it('removes a hero and their exclusive together without modifying the battle state', () => {
    const s = createFreshSave(0);
    const battle = () => createBattleState(CAMPAIGN_STAGES[0], s, 419);
    const first = battle();
    const impact = formationImpact(s);
    const hero = impact.items.find(x => x.kind === 'deity')!;
    const missing = {...s, formation:s.formation.map(id=>id===hero.id?null:id)};
    expect(hero.delta).toBe(impact.total - formationPower(missing).total);
    expect(battle()).toEqual(first);
  });

  it('accounts for every preset with the same live card, bond and link formula', () => {
    const s = createFreshSave(0);
    for (const note of FIELD_NOTES) {
      s.formation = [...note.formation];
      s.equippedTreasures = [...note.treasures];
      s.deckScrolls = [...note.scrolls];
      s.unlockedScrolls = [...ALL_SCROLL_IDS];
      for (const id of note.formation) s.roster[id] = trained(id);
      for (const id of note.treasures) s.treasures[id] = { id, level:20, refine:5 };
      const p=formationPower(s);
      const sum=note.formation.reduce((n,id)=>n+cardPower(s,'deity',id).total,0);
      expect(sum).toBe(p.deities+p.exclusives);
      expect(p.total).toBe(sum+p.treasures+p.actives+p.manuscripts+p.resonance+p.bonds);
      expect(formationImpact({...s,deckScrolls:[...s.deckScrolls].reverse()}).total).toBe(p.total);
      const html=powerLedger(s,gl);
      expect(html).toContain('战力构成');
      expect(html).not.toMatch(/实测|胜率|全阵预估/);
      s.roster[note.formation[0]].level=49;
      expect(formationPower(s).total).toBeLessThan(p.total);
    }
  });
});
