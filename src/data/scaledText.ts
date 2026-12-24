import type { SkillSpec, TreasureActiveEffect } from '../types';

type Coefficients = Partial<Pick<SkillSpec,
  'power' | 'secondaryPower' | 'healRatio' | 'shieldRatio' | 'selfHealMaxHpRatio' | 'selfShieldMaxHpRatio'
>> & Pick<TreasureActiveEffect, 'healMaxHpRatio' | 'shieldMaxHpRatio'>;

/** Only named coefficients scale. Two identical printed percentages may represent
 * a level-scaled shield and a fixed status, so never replace bare numbers in prose. */
export function scaledText(template: string, data: Coefficients, multiplier: number): string {
  return template.replace(/\{(\w+)\}/g, (_, field: keyof Coefficients) => {
    const value = data[field];
    if (typeof value !== 'number') throw new Error('Missing skill coefficient: ' + field);
    return Math.round(value * multiplier * 10000) / 100 + '%';
  });
}
