import { FIELD_NOTES } from '../../data/fieldNotes';
import { describe, expect, it } from 'vitest';
import { buildEndlessStage, CAMPAIGN_STAGES } from '../../data/campaign';
import { PLAYABLE_DEITY_IDS } from '../../data/deities';
import { EMPIRICAL_META_LINEUPS, extractSynergyBadges } from '../../data/recommendedLineups';
import { ALL_SCROLL_IDS } from '../../data/scrolls';
import { ALL_TREASURE_IDS } from '../../data/treasures';
import {
  accessibleStages,
  analyzeStage,
  nextStage,
  recommendLineups,
  stagePrizes,
  suggestFormation,
  type RecommendationMode,
} from '../campaignPlan';
import { MAX_HEROES, MAX_RELICS, MAX_SCROLLS } from '../limits';
import { applyLineup, hasCard, undoLineup } from '../loadout';
import { applyGrowthRank } from '../progression';
import { formationPower } from '../power';
import { applyPreset, claimBattleVictory, createFreshSave, saveCurrentAsPreset } from '../saveManager';
import type { SaveSlotData } from '../../types';

function createFullEndgameSave(): SaveSlotData {
  const s = createFreshSave(0);
  s.roster = {};
  for (const id of PLAYABLE_DEITY_IDS) {
    const owned = { id, level: 50, stars: 5, realm: 4, skillLv: 5, awakened: true };
    applyGrowthRank(owned);
    s.roster[id] = owned;
  }
  s.treasures = {};
  for (const tid of ALL_TREASURE_IDS) {
    const owned = { id: tid, level: 20, refine: 5 };
    applyGrowthRank(owned);
    s.treasures[tid] = owned;
  }
  s.unlockedScrolls = [...ALL_SCROLL_IDS];
  s.clearedStages = CAMPAIGN_STAGES.map((st) => st.id);
  s.endlessFloor = 60;
  return s;
}

describe('出征 → 奖励 → 养成', () => {
  it('keeps V2 chapter access, with the latest and previous endless floors', () => {
    const s = createFreshSave(0);
    expect(accessibleStages(s)).toHaveLength(15);
    expect(nextStage(s).id).toBe('1-1');
    s.clearedStages.push(...CAMPAIGN_STAGES.map(v=>v.id));
    expect(nextStage(s).id).toBe('endless-1');
    s.endlessFloor=15;
    s.clearedStages.push('endless-14');
    expect(accessibleStages(s).slice(15).map(v=>v.id)).toEqual(['endless-14','endless-15']);
    expect(nextStage(s).id).toBe('endless-15');
  });
  it('pays exactly the preview on first and repeat clears with no duplicate unlocks', () => {
    const s=createFreshSave(0);
    for (const stage of [...CAMPAIGN_STAGES,buildEndlessStage(1),buildEndlessStage(3)]) {
      for (const pass of [0,1]) {
        const { unlocks,...reward }=stagePrizes(s,stage);
        expect(reward.firstClear).toBe(!pass);
        const before=structuredClone(s);
        expect(claimBattleVictory(s,stage,stage.id+pass)).toMatchObject({ ...reward, unlockedScrollNames:unlocks.map(v=>v.name) });
        for (const k of ['gold','jade'] as const) {
          expect(s[k]-before[k]).toBe(reward[k]);
        }
        const id = reward.companion;
        const joined = id ? { [id]: { id, level:1, stars:1, realm:0, skillLv:1 } } : {};
        expect(s.roster).toEqual({ ...before.roster, ...joined });
        expect(s.treasures).toEqual(before.treasures);
        for (const k of ['elixir','spiritStone','scroll','essence','experience']) expect(reward).not.toHaveProperty(k);
        expect(s.unlockedScrolls).toEqual([...before.unlockedScrolls,...unlocks.map(v=>v.id)]);
      }
    }
    expect(s.unlockedScrolls).toHaveLength(18);
    expect(Object.keys(s.roster)).toContain('wen_zhong');
    expect(Object.keys(s.roster)).toHaveLength(10);
  });
  it('leaves all five presets intact until a specific replacement is requested', () => {
    const s=createFreshSave(0);
    while (s.presets.length<5) saveCurrentAsPreset(s,'第二队');
    const before=structuredClone(s.presets);
    expect(saveCurrentAsPreset(s,'第六队')).toBeNull();
    expect(s.presets).toEqual(before);
    expect(new Set(s.presets.map(v=>v.id)).size).toBe(5);
    s.deckScrolls=[];
    expect(saveCurrentAsPreset(s,'仅神将灵宝',s.presets[0].id)).toMatchObject({ deckScrolls:[] });
    expect(s.presets.slice(1)).toEqual(before.slice(1));
    s.deckScrolls=['array_bagua'];
    expect(applyPreset(s,s.presets[0].id)).toBe(true);
    expect(s.deckScrolls).toEqual([]);
  });
  it('fills both rows with six unique owned heroes when available', () => {
    const s = createFreshSave(0);
    s.roster.sun_wukong = { ...s.roster.nezha, id:'sun_wukong' };
    for (const stage of CAMPAIGN_STAGES) {
      const ids = suggestFormation(s,stage).filter(Boolean);
      expect(new Set(ids).size).toBe(6);
      expect(ids.sort()).toEqual(Object.keys(s.roster).sort());
    }
  });
  it('previews valid unique formations even with fewer than five deities', () => {
    const s=createFreshSave(0);
    for (const id of Object.keys(s.roster)) {
      for (const stage of CAMPAIGN_STAGES) {
        const ids=suggestFormation(s,stage).filter(Boolean);
        expect(new Set(ids).size).toBe(Object.keys(s.roster).length);
      }
      delete s.roster[id];
    }
  });
});

describe('V6.1 实证军师荐阵（Lineup Recommender）', () => {
  const allTestStages = [
    ...CAMPAIGN_STAGES,
    ...Array.from({ length: 16 }, (_, i) => buildEndlessStage(i + 1)),
  ];

  it('enforces strict ownership, uniqueness, and length invariants across all 3 modes and 31 stages', () => {
    const saves = [createFreshSave(0), createFullEndgameSave()];
    const modes: RecommendationMode[] = ['best_owned', 'stage_counter', 'meta_top'];

    for (const save of saves) {
      for (const stage of allTestStages) {
        for (const mode of modes) {
          const recs = recommendLineups(save, stage, mode);
          expect(recs.length).toBeGreaterThanOrEqual(1);
          if (mode === 'meta_top') {
            expect(recs).toHaveLength(EMPIRICAL_META_LINEUPS.length+FIELD_NOTES.length);
          }

          for (const rec of recs) {
            const { formation, equippedTreasures, deckScrolls } = rec.playable;
            expect(formation).toHaveLength(MAX_HEROES);
            expect(equippedTreasures).toHaveLength(MAX_RELICS);
            expect(deckScrolls.length).toBeLessThanOrEqual(MAX_SCROLLS);

            const heroes = formation.filter((id): id is string => !!id);
            expect(new Set(heroes).size).toBe(heroes.length);
            for (const id of heroes) expect(hasCard(save, 'deity', id)).toBe(true);

            const relics = equippedTreasures.filter((id): id is string => !!id);
            expect(new Set(relics).size).toBe(relics.length);
            for (const id of relics) expect(hasCard(save, 'treasure', id)).toBe(true);

            expect(new Set(deckScrolls).size).toBe(deckScrolls.length);
            for (const id of deckScrolls) expect(hasCard(save, 'scroll', id)).toBe(true);
          }
        }
      }
    }
  });

  it('produces exact non-colliding substitutions for every missing card in meta_top on fresh/partial saves', () => {
    const fresh = createFreshSave(0);
    const stage = CAMPAIGN_STAGES[8]; // 3-3
    const metas = recommendLineups(fresh, stage, 'meta_top');
    expect(metas).toHaveLength(6+FIELD_NOTES.length);

    for (const rec of metas) {
      const missingDeities = rec.ideal.formation.filter((id) => id && !hasCard(fresh, 'deity', id)).length;
      const missingRelics = rec.ideal.equippedTreasures.filter((id) => id && !hasCard(fresh, 'treasure', id)).length;
      const missingScrolls = rec.ideal.deckScrolls.filter((id) => !hasCard(fresh, 'scroll', id)).length;
      expect(rec.substitutions).toHaveLength(missingDeities + missingRelics + missingScrolls);

      for (const sub of rec.substitutions) {
        expect(hasCard(fresh, sub.kind, sub.idealId)).toBe(false);
        if (sub.substituteId !== null) {
          expect(hasCard(fresh, sub.kind, sub.substituteId)).toBe(true);
        }
      }

      // Playable lineup remains 100% unique & owned
      const heroes = rec.playable.formation.filter((id): id is string => !!id);
      const relics = rec.playable.equippedTreasures.filter((id): id is string => !!id);
      expect(new Set(heroes).size).toBe(heroes.length);
      expect(new Set(relics).size).toBe(relics.length);
      expect(new Set(rec.playable.deckScrolls).size).toBe(rec.playable.deckScrolls.length);
    }
  });

  it('supports atomic 14-slot applyLineup and undoLineup round-trip without losing state', () => {
    const save = createFullEndgameSave();
    const before = {
      formation: [...save.formation],
      equippedTreasures: [...save.equippedTreasures],
      deckScrolls: [...save.deckScrolls],
    };
    const rec = recommendLineups(save, buildEndlessStage(50), 'best_owned')[0];
    expect(rec.diff.identical).toBe(false);

    applyLineup(save, {
      formation: [...rec.playable.formation],
      equippedTreasures: [...rec.playable.equippedTreasures],
      deckScrolls: [...rec.playable.deckScrolls],
    });
    expect(save.formation).toEqual(rec.playable.formation);
    expect(save.equippedTreasures).toEqual(rec.playable.equippedTreasures);
    expect(save.deckScrolls).toEqual(rec.playable.deckScrolls);

    expect(undoLineup(save)).toBe(true);
    expect(save.formation).toEqual(before.formation);
    expect(save.equippedTreasures).toEqual(before.equippedTreasures);
    expect(save.deckScrolls).toEqual(before.deckScrolls);
  });

  it('only counts equipped relics and learned gifts in recommendations and party power', () => {
    const s = createFullEndgameSave();
    const profile = analyzeStage(buildEndlessStage(88));
    s.formation = ['pangu','sun_wukong','ao_bing','nuwa','baize','laojun'];
    s.equippedTreasures = ['kaiti_axe','qian_kun_ding','chaos_bell','xuanyuan_sword'];
    const badges = () => {
      const [a,b,c,d=null] = s.equippedTreasures;
      return extractSynergyBadges(s, {...s,equippedTreasures:[a,b,c,d]}, profile).map(b=>b.label);
    };
    const links = () => formationPower(s).links.map(l=>l.name);
    expect(badges()).toEqual(expect.arrayContaining(['盘古·化盾开天','乾坤鼎·反震回怒','补天破界·孙悟空']));
    expect(links()).toEqual(expect.arrayContaining(['化盾开天 · 盘古','乾坤鼎 · 反震回怒','补天破界 · 孙悟空']));
    s.roster.nuwa.awakened = s.roster.pangu.awakened = false;
    expect(badges().join()).not.toMatch(/化盾开天|补天破界/);
    expect(links().join()).not.toMatch(/化盾开天|补天破界/);
    s.roster.pangu.awakened = true;
    s.equippedTreasures = [null,null,null,null];
    expect(badges().join()).not.toMatch(/化盾开天|反震回怒/);
    expect(links().join()).not.toMatch(/化盾开天|反震回怒/);
  });

  it('recommends accurate stage counters for array bosses, backline snipers, and avoids double-healer traps', () => {
    const endgame = createFullEndgameSave();

    // 3-3, 4-3, 5-3 array stages -> array break counter & badge
    for (const sid of ['3-3', '4-3', '5-3']) {
      const st = CAMPAIGN_STAGES.find((v) => v.id === sid)!;
      expect(analyzeStage(st).hasEnemyArray).toBe(true);
      const rec = recommendLineups(endgame, st, 'stage_counter')[0];
      expect(rec.badges.some((b) => b.label === '破阵反制')).toBe(true);
    }

    // 4-1 & Endless floor 4 (穿云猎阵) -> backline protection counter
    const sniperStage = buildEndlessStage(4);
    expect(analyzeStage(sniperStage).hasBacklineSnipers).toBe(true);
    const sniperRec = recommendLineups(endgame, sniperStage, 'stage_counter')[0];
    expect(sniperRec.badges.some((b) => b.label === '护后防切')).toBe(true);

    // Anti-trap: never pairs two pure healers (e.g. nuwa + guanyin) on endgame high endless
    const bestHigh = recommendLineups(endgame, buildEndlessStage(60), 'best_owned')[0];
    const pureHealers = bestHigh.playable.formation.filter((id) =>
      id && ['nuwa', 'guanyin', 'tang_sanzang'].includes(id),
    );
    expect(pureHealers.length).toBeLessThanOrEqual(1);
  });

  it('refreshes the three tabs after roster, stage and loadout changes without sharing returned arrays', () => {
    const save = createFullEndgameSave();
    const check = (floor:number) => {
      const stage = buildEndlessStage(floor);
      for (const mode of ['best_owned','stage_counter','meta_top'] as const) {
        const result = recommendLineups(save, stage, mode);
        expect(result).toEqual(recommendLineups(structuredClone(save), stage, mode));
        result[0].playable.formation.fill(null);
      }
    };
    check(55);
    check(55);
    const original = save.roster.hongjun;
    save.roster.hongjun = { ...original };
    original.level = 1;
    original.awakened = false;
    check(55);
    save.roster.hongjun.level = 1;
    save.roster.hongjun.awakened = false;
    delete save.roster.nuwa;
    check(55);
    check(205);
    delete save.treasures.chaos_bell;
    save.unlockedScrolls = save.unlockedScrolls.slice(1);
    check(205);
  });

  it('completes all 3 modes fast (< 15 ms) with zero live battle simulation', () => {
    const endgame = createFullEndgameSave();
    const stage = buildEndlessStage(55);
    // Warmup JIT
    recommendLineups(endgame, stage, 'best_owned');
    const t0 = performance.now();
    recommendLineups(endgame, stage, 'best_owned');
    recommendLineups(endgame, stage, 'stage_counter');
    recommendLineups(endgame, stage, 'meta_top');
    const elapsed = performance.now() - t0;
    expect(elapsed).toBeLessThan(15);
  });
});
