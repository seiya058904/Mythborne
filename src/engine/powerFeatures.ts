import { powerRole } from './powerRole';
import { DEITIES } from '../data/deities';
import { SECRET_SCROLLS } from '../data/scrolls';
import { computeResonance, getTreasurePassiveValue, TREASURES } from '../data/treasures';
import { computeSynergies } from './bonds';
import { hasCard, slotsOf, type Collection } from './loadout';
import { MAX_HEROES, MAX_RELICS, MAX_SCROLLS } from './limits';
import { calibratedStats } from './progression';
import type { SaveSlotData } from '../types';

export function studyFeatures(save: SaveSlotData, disabledBond?: string) {
  const valid = (kind: Collection, n: number) => [...new Set(slotsOf(save, kind).slice(0, n)
    .filter((id): id is string => !!id && hasCard(save, kind, id)))];
  const heroes = valid('deity', MAX_HEROES);
  const relics = valid('treasure', MAX_RELICS);
  const scrolls = valid('scroll', MAX_SCROLLS);
  const f: Record<string, number> = {};
  const add = (key: string, value: number) => { if (value) f[key] = (f[key] ?? 0) + value; };
  if (!heroes.length) return { offset: 0, f, empty: true };

  const data = heroes.map(id => {
    const owned = save.roster[id], def = DEITIES[id], stats = calibratedStats(owned);
    const mass = Math.sqrt(stats.atk * stats.hp / (def.baseStats.atk * def.baseStats.hp));
    const rear = save.formation.indexOf(id) >= 3;
    return { id, owned, def, mass, rear };
  });
  const mass = data.reduce((sum, hero) => sum + hero.mass, 0);
  const n = heroes.length;
  const growth = Math.log(mass / n);
  add('intercept', 1);
  add('growth', growth);
  add('growthSquared', growth * growth);
  add('size', Math.log(n / 6));
  add('small', Math.max(0, 4 - n) / 3);
  add('investmentSpread', data.reduce((sum, hero) => sum + Math.abs(Math.log(hero.mass) - growth), 0) / n);
  let pressure = 0, cover = 0, sustain = 0;
  for (const { id, owned, def, mass: individual, rear } of data) {
    const share = individual / mass;
    add('hero:' + id, share);
    add('growth:' + id, share * growth / 2.5);
    add('awake:' + id, owned.awakened ? share : 0);
    add('awake', owned.awakened ? share : 0);
    add('rear:' + id, rear ? share : -share);
    const featureRole = powerRole(id, def.role);
    add('role:' + featureRole, share);
    add('rearRole:' + featureRole, rear ? share : -share);
    if (featureRole === 'tank' || featureRole === 'warrior') cover += rear ? 0 : share;
    if (featureRole === 'support') sustain += share;
    if (def.basic.power > 0) pressure += share;
    add('skillRank', share * (owned.skillLv - 1) / 4);
  }
  add('coverSquared', cover * cover);
  add('sustainSquared', sustain * sustain);
  add('pressureSquared', pressure * pressure);
  add('coverSustain', cover * sustain);
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = data[i], b = data[j];
      const share = Math.min(a.mass, b.mass) / mass;
      add('pair:' + [a.id, b.id].sort().join('+'), share);
      if (Math.abs(save.formation.indexOf(a.id) - save.formation.indexOf(b.id)) === 3) {
        const front = a.rear ? b : a;
        if (front.id === 'pangu' || front.id === 'donghuang' || front.id === 'ao_bing' || front.id === 'zhu_bajie')
          add('column:' + front.id, share);
      }
    }
  }

  const bonds = computeSynergies(heroes).filter(b => b.id !== disabledBond);
  for (const bond of bonds) add('bond:' + bond.id,
    data.filter(h => bond.members.includes(h.id)).reduce((sum, h) => sum + h.mass / mass, 0));
  const resonance = computeResonance(relics);
  add('resonance:' + resonance.pattern, relics.length ? 1 : 0);
  const hasArray = scrolls.some(id => SECRET_SCROLLS[id].category === 'array') || !!(heroes.includes('fuxi') && save.roster.fuxi.awakened);
  const hasGuardian = scrolls.some(id => SECRET_SCROLLS[id].category === 'guardian');
  add('relicCount', relics.length / 4);
  add('scrollCount', scrolls.length / 4);
  for (const id of relics) {
    const def = TREASURES[id], owned = save.treasures[id];
    const scale = getTreasurePassiveValue(def, owned.level, owned.refine) / def.passiveVal;
    add('relic:' + id, .25);
    add('relicTraining', Math.log(scale) / 4);
    add('relicTraining:' + id, Math.log(scale) / 4);
    if ((def.passiveKey === 'array_fortify' && hasArray) || (def.passiveKey === 'guardian_empower' && hasGuardian))
      add('relicEnabled:' + id, .25);
    const key = heroes.includes('pangu') && id === 'kaiti_axe' ? 'pangu'
      : heroes.includes('laojun') && scrolls.some(s => SECRET_SCROLLS[s].category === 'art') ? 'laojun' : '';
    if (key) add('relicCombo:' + key, .25);
  }
  for (const id of scrolls) {
    add('scroll:' + id, .25);
    add('scrollCategory:' + SECRET_SCROLLS[id].category, .25);
  }
  if (hasArray && heroes.includes('fuxi')) add('array:fuxi', .25);
  return { offset: Math.log(mass / 6), f, empty: false };
}
