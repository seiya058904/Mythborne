import { DEITIES, getSkillMultiplier, PLAYABLE_DEITY_IDS } from '../data/deities';
import type { BattleUnit } from '../types';

type Kind = 'basic' | 'exclusive' | 'ultimate';
type Fighter = Pick<BattleUnit,'deityId'|'atk'|'skillLv'|'level'>;
function skill(id:string,kind:Kind) {
  const hero=DEITIES[id];
  return kind==='exclusive' ? hero.exclusive.skill : hero[kind];
}

// Compare with the middle offensive spell at the same investment. Permanent
// growth raises the reference. A rare hero's superior attack, multipliers,
// armour penetration and temporary boosts still show up in the actual hit.
function middle(kind:Kind) {
  const hits=PLAYABLE_DEITY_IDS.map(id=>DEITIES[id].baseStats.atk*skill(id,kind).power)
    .filter(v=>v>0).sort((a,b)=>a-b);
  return hits[Math.floor(hits.length/2)];
}
const typical={ basic:middle('basic'),exclusive:middle('exclusive'),ultimate:middle('ultimate') };

export function impactReference(source:Fighter|undefined, kind:Kind, defense:number) {
  if (!source?.atk || !DEITIES[source.deityId] || !Number.isFinite(defense)) return 0;
  const growth=source.atk / DEITIES[source.deityId].baseStats.atk;
  const slices=Math.max(1,skill(source.deityId,kind).hits??1);
  // In 864 tactical runs, build synergies amplify a typical late-game
  // contact more than an opening one, especially a basic attack. The ramp
  // is shared by all heroes, including the outliers (v7_sim/hitGrades).
  const progress=Math.min(1,Math.max(0,((source.level??1)-1)/49));
  const field=1+progress*(kind==='basic'?1.6:.93);
  return Math.max(1,typical[kind]*growth*field*getSkillMultiplier(source.skillLv)*260/(260+Math.max(0,defense))/slices);
}

// Grade the damage that got through, never the text on the counter.
// A huge health loss also matters when the enemy has little armour or HP.
// Reserve the storm for strong moves, so every opening one-shot isn't black.
export function impactGrade(ratio:number, wound:number) {
  if (ratio>=5 || ratio>=3 && wound>=.70 || ratio>=2.45 && wound>=.96) return 'storm';
  if (ratio>=2.35 || ratio>=1.8 && wound>=.5 || wound>=.80) return 'prism';
  if (ratio>=1.38 || wound>=.45) return 'violet';
  return 'gold';
}

export function impactWeight(ratio:number,wound:number) {
  return Math.min(1, Math.max(wound, Math.log2(1+Math.max(0,ratio))/2.42));
}
