import { HERO_EMPIRICAL } from '../../../scripts/lineup-history';
import { describe, expect, it } from 'vitest';
import { buildEndlessStage, CAMPAIGN_STAGES } from '../../data/campaign';
import { DEITIES, PLAYABLE_DEITY_IDS } from '../../data/deities';
import { analyzeStage, extractSynergyBadges, lineupTags, recommendLineups } from '../../data/recommendedLineups';
import { createFreshSave } from '../saveManager';

const newcomers = ['hongjun', 'luohou', 'xifang', 'donghuang', 'yuhuang', 'kunpeng'];
const finalStage = CAMPAIGN_STAGES.find(stage => stage.id === '5-3')!;

function trained(ids: string[]) {
  const s = createFreshSave(0);
  s.roster = Object.fromEntries(ids.map(id => [id, { id, level:50, stars:5, skillLv:5, realm:4, awakened:true }]));
  s.formation = ids.slice(0, 6);
  s.treasures = {};
  s.equippedTreasures = [null, null, null, null];
  s.deckScrolls = [];
  s.unlockedScrolls = [];
  return s;
}

describe('军师荐阵 · 当前招式与历史样本', () => {
  it('keeps the historical roster intact and reads current counters for every playable hero', () => {
    expect(PLAYABLE_DEITY_IDS.filter(id => !HERO_EMPIRICAL[id]).sort()).toEqual([...newcomers].sort());
    for (const id of PLAYABLE_DEITY_IDS) {
      const d = DEITIES[id];
      const skills = [d.basic, d.ultimate, d.exclusive.skill];
      const tags = lineupTags(id);
      expect(tags.has('array_break'), id).toBe(skills.some(sk => sk.breakArray));
      expect(tags.has('backline_snipe'), id).toBe(skills.some(sk => sk.target === 'back_enemy'));
      expect(tags.has('cleanse'), id).toBe(id === 'zhu_bajie' || skills.some(sk => sk.cleanseCount));
      for (const old of HERO_EMPIRICAL[id]?.tags ?? []) expect(tags.has(old), id + ' ' + old).toBe(true);
    }
    for (const id of ['fuxi', 'yuhuang', 'donghuang']) expect(lineupTags(id).has('rage_drain')).toBe(true);
    for (const id of ['guanyin', 'sha_wujing', 'yuhuang', 'hongjun', 'xifang', 'ao_bing']) expect(lineupTags(id).has('rage_battery')).toBe(true);
    expect(lineupTags('luohou').has('shield_break')).toBe(true);
    for (const [id, tag] of [['hongjun','shield_break'], ['yunxiao','rage_battery']] as const) {
      expect(lineupTags(id, true).has(tag)).toBe(true);
      expect(lineupTags(id, false).has(tag)).toBe(false);
    }
  });

  it('recognizes counter options from hero skills even without any equipment or scrolls', () => {
    const s = trained(newcomers);
    const profile = analyzeStage(finalStage);
    const labels = (id: string) => extractSynergyBadges(s, {
      formation:[id], equippedTreasures:[null,null,null,null], deckScrolls:[],
    }, profile).map(b => b.label);
    for (const id of ['hongjun', 'xifang']) expect(labels(id)).toContain('净厄解控');
    expect(labels('luohou')).toContain('破阵反制');
    expect(labels('donghuang')).not.toContain('破阵反制');
    const rec = recommendLineups(s, finalStage, 'stage_counter')[0];
    expect(rec.badges.map(b => b.label)).toEqual(expect.arrayContaining(['净厄解控','破阵反制']));
    expect(rec.rationale.caution).not.toContain('破阵玄光锥尚未解锁');
  });

  it('admits trained newcomers but does not displace trained teams with level-one cards', () => {
    const s = trained(PLAYABLE_DEITY_IDS);
    const stage = buildEndlessStage(61);
    const pick = () => recommendLineups(s, stage, 'best_owned')[0].playable.formation;
    const formation = pick();
    expect(formation).toContain('hongjun');
    expect(DEITIES[formation[1]!].role).toBe('tank');
    for (const id of newcomers) s.roster[id] = {id, level:1, stars:1, skillLv:1, realm:0};
    expect(pick().filter(id => id && newcomers.includes(id))).toEqual([]);
  });

  it('identifies guest threats from the first rotation in the actual endless stages', () => {
    const threat = (floor:number, id:string) => {
      const stage = buildEndlessStage(floor);
      const guest = stage.enemies.find(enemy => enemy.deityId === id)!;
      return analyzeStage({ ...stage, enemies:[guest], enemyArrayId:undefined });
    };
    expect(threat(17, 'yuhuang').hasHeavyDebuff).toBe(true);
    expect(threat(20, 'kunpeng').hasBacklineSnipers).toBe(true);
    expect(threat(22, 'hongjun').hasEnemyHealers).toBe(true);
    expect(threat(27, 'xifang').hasHeavyShields).toBe(true);
    expect(threat(31, 'donghuang').hasHeavyDebuff).toBe(true);
  });
  it('distinguishes opening arrays and single-target ultimates from phase changes and area attacks',()=>{
    const gate=CAMPAIGN_STAGES.find(st=>st.id==='3-3')!;
    expect(analyzeStage(gate).hasEnemyArray).toBe(true);
    expect(analyzeStage({...gate,enemyArrayId:undefined}).hasEnemyArray).toBe(false);
    expect(analyzeStage(gate).hasAoEBossUlt).toBe(false);
    expect(analyzeStage(finalStage).hasAoEBossUlt).toBe(true);
    expect(analyzeStage(finalStage).hasEnemyArray).toBe(true);
    const fire=buildEndlessStage(226);
    expect(analyzeStage(fire).burnCasters).toBeGreaterThanOrEqual(2);
    expect(analyzeStage({...fire,enemies:[]}).burnCasters).toBe(0);
  });
  it('does not advertise backline cover across an empty column',()=>{
    const s=trained(['pangu','nuwa']);
    const profile=analyzeStage(buildEndlessStage(4));
    const labels=()=>extractSynergyBadges(s,{
      formation:s.formation,equippedTreasures:[null,null,null,null],deckScrolls:[],
    },profile).map(b=>b.label);
    s.formation=['pangu',null,null,null,'nuwa',null];
    expect(labels()).not.toContain('护后防切');
    s.formation=['pangu',null,null,'nuwa',null,null];
    expect(labels()).toContain('护后防切');
  });
});
