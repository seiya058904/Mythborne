import { formationPower } from '../power';
import { FIELD_NOTES } from '../../data/fieldNotes';
import { describe, expect, it } from 'vitest';
import { buildEndlessStage } from '../../data/campaign';
import { DEITIES, PLAYABLE_DEITY_IDS } from '../../data/deities';
import { EMPIRICAL_META_LINEUPS, recommendLineups } from '../../data/recommendedLineups';
import { ALL_SCROLL_IDS } from '../../data/scrolls';
import { ALL_TREASURE_IDS, computeResonance, TREASURES } from '../../data/treasures';
import { createBattleState, simulateFullBattle } from '../battleEngine';
import { applyLineup } from '../loadout';
import { createFreshSave } from '../saveManager';

const stage = buildEndlessStage(88);
function owned(missing: string[] = []) {
  const s = createFreshSave(0);
  s.roster = {};
  s.treasures = {};
  for(const id of PLAYABLE_DEITY_IDS) if(!missing.includes(id))
    s.roster[id] = {id,level:50,stars:5,realm:4,skillLv:5,awakened:true};
  for(const id of ALL_TREASURE_IDS) if(!missing.includes(id))
    s.treasures[id] = {id,level:20,refine:5};
  s.unlockedScrolls = ALL_SCROLL_IDS.filter(id=>!missing.includes(id));
  s.formation = s.formation.map(id=>id&&s.roster[id]?id:null);
  s.equippedTreasures.forEach((id,i)=>{if(id&&!s.treasures[id])s.equippedTreasures[i]=null;});
  s.deckScrolls = s.deckScrolls.filter(id=>s.unlockedScrolls.includes(id));
  return s;
}

describe('recommended lineup repairs',()=>{
  it('preserves every complete preset, omits historical rates, and never edits the save',()=>{
    const s = owned();
    const original = structuredClone(s);
    for(const rec of recommendLineups(s,stage,'meta_top')) {
      expect(rec.playable).toEqual(rec.ideal);
      const note=FIELD_NOTES.find(n=>'meta_'+n.id===rec.id);
      expect(rec.tierTag).toContain(note?'天机阵谱':'经典阵容');
      expect(rec.tierTag).not.toMatch(/胜率|实测|抽测/);
      if(note)expect(rec.rationale.caution).toBe(note.tip);
    }
    for(const mode of ['best_owned','stage_counter'] as const)
      for(const rec of recommendLineups(s,stage,mode))
        expect(JSON.stringify(rec)).not.toMatch(/实证最优|胜率|100%/);
    expect(s).toEqual(original);
  });
  function strongest(s: ReturnType<typeof owned>) {
    const score=(n:typeof FIELD_NOTES[number])=>formationPower({...s, formation:[...n.formation],
      equippedTreasures:[...n.treasures],deckScrolls:[...n.scrolls]}).total;
    return FIELD_NOTES.filter(n=>n.formation.every(id=>s.roster[id])).sort((a,b)=>score(b)-score(a))[0];
  }
  it('selects by official power only among complete trained presets in range',()=>{
    const s=owned(),st=buildEndlessStage(250),first=strongest(s);
    const best=()=>recommendLineups(s,st,'best_owned')[0];
    const exact={formation:first.formation,equippedTreasures:first.treasures,deckScrolls:first.scrolls};
    expect(best().playable).toEqual(exact);
    expect(best().tierTag).toContain('天机阵谱');
    expect(recommendLineups(s,buildEndlessStage(125),'best_owned')[0].tierTag).not.toContain('天机阵谱');
    expect(recommendLineups(s,buildEndlessStage(415),'best_owned')[0].tierTag).not.toContain('天机阵谱');
    s.roster[first.formation[0]].awakened=false;
    expect(best().playable).not.toEqual(exact);
    s.roster[first.formation[0]].awakened=true;
    s.treasures.chaos_bell.level=10;
    expect(best().tierTag).not.toContain('天机阵谱');
    s.treasures.chaos_bell.level=20;
    s.unlockedScrolls=s.unlockedScrolls.filter(id=>id!=='art_battle_drum');
    // Sustain presets do not need the drum. Match an intact alternative before falling back.
    const alternative = best();
    expect(alternative.tierTag).toContain('天机阵谱');
    expect(alternative.playable.deckScrolls).not.toContain('art_battle_drum');
    expect(FIELD_NOTES.some(n => n.formation.join() === alternative.playable.formation.join()
      && n.scrolls.join() === alternative.playable.deckScrolls.join())).toBe(true);
    s.unlockedScrolls=s.unlockedScrolls.filter(id=>id!=='array_liangyi');
    expect(best().tierTag).not.toContain('天机阵谱');
    expect(best().playable.deckScrolls).not.toContain('art_battle_drum');
    expect(best().playable.deckScrolls).not.toContain('array_liangyi');
  });
  it('prioritizes the threats actually present, and keeps a team without either ancestor',()=>{
    const s=owned(['donghuang','xifang']);
    const stageChoice=(floor:number)=>recommendLineups(s,buildEndlessStage(floor),'stage_counter')[0].playable.formation;
    expect(stageChoice(226)).toContain('tieshan');
    expect(stageChoice(228)).toContain('pangu');
    const partial=owned(['luohou','hongjun']);
    const chosen=recommendLineups(partial,buildEndlessStage(210),'best_owned')[0];
    expect(chosen.playable.formation).toEqual(strongest(partial).formation);
    const noLotus=owned(['luohou','hongjun','xifang']);
    expect(recommendLineups(noLotus,buildEndlessStage(210),'best_owned')[0].playable.formation)
      .toEqual(FIELD_NOTES.find(n=>n.id==='peak_sages')!.formation);
    expect(chosen.tierTag).toContain('天机阵谱');
  });
  it('keeps both leading teams and offers the complete Sanqing when the other supports are missing',()=>{
    const deep=buildEndlessStage(365);
    const first=(missing:string[])=>recommendLineups(owned(missing),deep,'best_owned')[0].playable;
    for(const missing of [[],['tongtian'],['donghuang'],['donghuang','tongtian','tieshan']])
      expect(first(missing).formation).toEqual(strongest(owned(missing)).formation);
    expect(recommendLineups(owned(['donghuang','tongtian','tieshan','pangu']),buildEndlessStage(374),'best_owned')[0].playable.formation)
      .toContain('shen_gongbao');
    const tri=first(['donghuang','shen_gongbao','tieshan']);
    expect(tri.formation).toEqual(expect.arrayContaining(['laojun','yuanshi','tongtian','hongjun','luohou','nuwa']));
    expect(tri.equippedTreasures).toEqual(['zi_jin_gourd','annihilation_mill','jade_disc_fate','chaos_bell']);
    expect(tri.deckScrolls).toEqual(['art_divine_focus','art_battle_drum','array_jiuqu','art_shift_formation']);
  });
  it('replaces the only team heal with a trained healer, not just a same-class mage',()=>{
    const s = owned(['laojun']);
    const rec = recommendLineups(s,stage,'meta_top').find(r=>r.id==='meta_burn_melt')!;
    const first = rec.substitutions[0].substituteId!;
    // 白泽 also heals allies while his ultimate targets the enemy team.
    const capable = (id:string)=>[DEITIES[id].ultimate,DEITIES[id].exclusive.skill]
      .some(sk=>(sk.target==='all_allies'||sk.target==='all_enemies') && !!sk.healRatio);
    expect(capable(first)).toBe(true);
    s.roster[first] = {id:first,level:1,stars:1,realm:0,skillLv:1};
    const next = recommendLineups(s,stage,'meta_top').find(r=>r.id===rec.id)!;
    expect(next.substitutions[0].substituteId).not.toBe(first);
    expect(capable(next.substitutions[0].substituteId!)).toBe(true);
  });
  it.each([...FIELD_NOTES,...EMPIRICAL_META_LINEUPS])('repairs only the missing slots of $name, then enters a real battle',meta=>{
    const missing = [meta.formation[0],meta.treasures[0],meta.scrolls[0]];
    const s = owned(missing);
    const rec = recommendLineups(s,stage,'meta_top').find(r=>r.id==='meta_'+meta.id)!;
    expect(rec.substitutions.map(x=>x.idealId)).toEqual(missing);
    expect(rec.playable.formation.slice(1)).toEqual(meta.formation.slice(1));
    expect(rec.playable.equippedTreasures.slice(1)).toEqual(meta.treasures.slice(1));
    expect(rec.playable.deckScrolls.slice(1)).toEqual(meta.scrolls.slice(1));
    expect(rec.tierTag).not.toMatch(/胜率|V6/);
    expect(JSON.stringify(rec.rationale)).not.toContain(DEITIES[missing[0]].name);
    applyLineup(s,rec.playable);
    const {state} = createBattleState(stage,s,101);
    expect(state.hand.length+state.drawPile.length).toBe(14);
    expect(state.units.filter(u=>u.team==='player').map(u=>u.deityId)).toEqual(rec.playable.formation);
  });
  it.each(['peak_sustain','peak_center','peak_monkey'])('replays the complete %s preset through the lineup menu', id=>{
    const s=owned();
    const floor=240, seed=380521+2*407;
    const encounter=buildEndlessStage(floor);
    const rec=recommendLineups(s,encounter,'meta_top').find(r=>r.id==='meta_'+id)!;
    applyLineup(s,rec.playable);
    expect(s.formation).toEqual(rec.ideal.formation);
    expect(s.equippedTreasures).toEqual(rec.ideal.equippedTreasures);
    expect(s.deckScrolls).toEqual(rec.ideal.deckScrolls);
    expect(simulateFullBattle(encounter,s,seed).winner).toBe('player');
  });
  it('reports open slots rather than claiming to have replaced missing cards',()=>{
    const s = createFreshSave(0);
    for(const rec of recommendLineups(s,stage,'meta_top')) {
      expect(rec.substitutions.some(n=>n.substituteId===null)).toBe(true);
      expect(rec.ownershipNote).toContain('仍有空位');
    }
  });
  it('keeps a trained same-tier path substitute when losing the only relic of its path',()=>{
    const s = owned(['jade_disc_fate']);
    for(const rec of recommendLineups(s,stage,'meta_top')) {
      const idx = rec.ideal.equippedTreasures.indexOf('jade_disc_fate');
      if(idx<0) continue;
      const replacement = rec.playable.equippedTreasures[idx]!;
      expect(TREASURES[replacement].path).toBe(TREASURES.jade_disc_fate.path);
      expect(computeResonance(rec.playable.equippedTreasures).pattern)
        .toBe(computeResonance(rec.ideal.equippedTreasures).pattern);
    }
  });
});
