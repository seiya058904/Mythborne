import { powerRole } from './powerRole';
import { POWER_MODEL } from './powerCoefficients';
import { studyFeatures } from './powerFeatures';
import { calibratedStats } from './progression';
import type { OwnedDeity, SaveSlotData } from '../types';
import { DEITIES } from '../data/deities';
import { hasCard } from './loadout';

const displayReferences = Object.entries(POWER_MODEL.anchorResiduals).map(([key, residual]) => {
  const [heroes, relics, scrolls] = key.split('|').map(part => part.split(','));
  return { heroes, relics, scrolls, residual };
});

export const powerCoefficient = (key: string) => POWER_MODEL.coef[key] ?? 0;
export const powerPoints = (logStrength: number) => Math.round(POWER_MODEL.scale * Math.exp(logStrength));

function formationReference(save: SaveSlotData) {
  if (save.formation.length !== 6 || save.formation.some(id => {
    const hero = id && save.roster[id];
    return !hero || hero.level !== 50 || !hero.awakened || hero.realm !== 4 || hero.stars !== 5 || hero.skillLv !== 5;
  }) || save.equippedTreasures.length !== 4 || save.equippedTreasures.some(id => {
    const relic = id && save.treasures[id];
    return !relic || relic.level !== 20 || relic.refine !== 5;
  }) || save.deckScrolls.length !== 4 ||
    save.deckScrolls.some(id => !save.unlockedScrolls.includes(id))) return undefined;
  const key = [save.formation.join(','), [...save.equippedTreasures].sort().join(','),
    [...save.deckScrolls].sort().join(',')].join('|');
  return POWER_MODEL.anchors[key];
}

export function modelStrength(save: SaveSlotData, disabledBond?: string) {
  const { offset, f, empty } = studyFeatures(save, disabledBond);
  if (empty) return -Infinity;
  return Object.entries(f).reduce((value, [name, weight]) => value + powerCoefficient(name) * weight, offset);
}

export function formationStrength(save: SaveSlotData, disabledBond?: string) {
  const reference = formationReference(save);
  if (reference === undefined) return modelStrength(save, disabledBond);
  if (!disabledBond) return reference;
  return reference + modelStrength(save, disabledBond) - modelStrength(save);
}

export const hasFormationReference = (save: SaveSlotData) => formationReference(save) !== undefined;

/**
 * Preserve the measured residual at the reference build and taper its
 * influence as slots and training differ. The neutral weight makes the
 * correction vanish continuously at the edge of the reference neighborhood.
 */
export function displayFormationStrength(save: SaveSlotData, disabledBond?: string) {
  const strength = modelStrength(save, disabledBond);
  if (!Number.isFinite(strength) || !displayReferences.length) return strength;
  if (hasFormationReference(save)) return formationStrength(save, disabledBond);
  const positions = save.formation.slice(0, 6);
  const equipped = new Set(save.equippedTreasures.slice(0, 4).filter(id => id && hasCard(save, 'treasure', id)));
  const prepared = new Set(save.deckScrolls.slice(0, 4).filter(id => hasCard(save, 'scroll', id)));
  let totalWeight = 1;
  let weightedResidual = 0;
  for (const reference of displayReferences) {
    let distance = 0;
    for (const [slot, id] of reference.heroes.entries()) {
      const hero = save.roster[id];
      if (!hero || !positions.includes(id)) {
        distance += .30;
        continue;
      }
      if (positions[slot] !== id) distance += .12;
      distance += (50 - hero.level) / 100 + (4 - hero.realm) * .025 +
        (5 - hero.stars) * .025 + (5 - hero.skillLv) * .025 + (hero.awakened ? 0 : .09);
    }
    for (const id of reference.relics) {
      const relic = save.treasures[id];
      distance += equipped.has(id) ? (20 - relic.level) / 100 + (5 - relic.refine) * .025 : .22;
    }
    for (const id of reference.scrolls) if (!prepared.has(id)) distance += .22;
    if (distance === 0) return strength + reference.residual;
    if (distance >= 1) continue;
    const weight = ((1 - distance) / distance) ** 2;
    totalWeight += weight;
    weightedResidual += weight * reference.residual;
  }
  return strength + weightedResidual / totalWeight;
}

/** A same-investment reference roster, using only the main effects of this hero. */
export function referenceDeityPower(owned: OwnedDeity) {
  const def = DEITIES[owned.id];
  if (!def?.playable) return 0;
  const stats = calibratedStats(owned);
  const growth = Math.log(Math.sqrt(stats.atk * stats.hp / (def.baseStats.atk * def.baseStats.hp)));
  return powerPoints(
    powerCoefficient('intercept') - Math.log(6) +
    growth * (1 + powerCoefficient('growth') + powerCoefficient('growth:' + owned.id) / 2.5) +
    growth * growth * powerCoefficient('growthSquared') +
    powerCoefficient('skillRank') * (owned.skillLv - 1) / 4 +
    powerCoefficient('hero:' + owned.id) + powerCoefficient('role:' + powerRole(owned.id, def.role)) +
    (owned.awakened ? powerCoefficient('awake') + powerCoefficient('awake:' + owned.id) : 0),
  );
}

/** Catalogue index for context-neutral items. The equipped marginal uses the whole build. */
export function referenceItemIndex(logLift: number) {
  return Math.round(1000 * Math.exp(8 * logLift));
}
