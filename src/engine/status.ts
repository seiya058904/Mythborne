import type { StatusKind } from '../types';

// The HUD and the combat rules must agree on what a cleanse or purge can
// remove. Persistent bonds and permanent creation stacks are neither.
export function isDebuff(kind: StatusKind) {
  return kind === 'burn' || kind === 'shock' || kind === 'wet' ||
    kind === 'stun' || kind === 'seal' || kind === 'atk_down' ||
    kind === 'def_down' || kind === 'spd_down' || kind === 'weak_spot' ||
    kind === 'sword_mark' || kind === 'duel' || kind === 'kindling' || kind === 'penance';
}

export function isBuff(kind: StatusKind) {
  return kind === 'shield' || kind === 'atk_up' || kind === 'def_up' ||
    kind === 'spd_up' || kind === 'crit_up' || kind === 'undying' ||
    kind === 'thorns' || kind === 'taunt' || kind === 'regen' ||
    kind === 'reserve' || kind === 'tailwind' || kind === 'sutra';
}
