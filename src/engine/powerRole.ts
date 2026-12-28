import type { RoleType } from '../types';

// The published power model was fitted to five historical feature keys.
// Keep those coefficients isolated from gameplay and the three current roles.
export function powerRole(id: string, role: RoleType) {
  if (id === 'tieshan' || id === 'shen_gongbao') return 'mage';
  if (id === 'niu_mowang' || id === 'xingtian' || id === 'zhao_gongming') return 'warrior';
  if (role !== 'damage') return role;
  if (['yang_jian','hou_yi','kunpeng'].includes(id)) return 'assassin';
  if (['sun_wukong','nezha','luohou'].includes(id)) return 'warrior';
  return 'mage';
}
