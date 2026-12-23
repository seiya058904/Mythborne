import { DEITIES, REALM_NAMES } from '../data/deities';
import type { OwnedDeity, SaveSlotData } from '../types';

export interface ComputedStats {
  hp: number;
  atk: number;
  def: number;
  spd: number;
  crit: number;
  critDmg: number;
  power: number;
}

export function getLevelCap(realm: number): number {
  return [10, 20, 30, 40, 50][Math.min(4, Math.max(0, realm))];
}

export function getLevelUpCost(level: number): { elixir: number; gold: number } {
  return {
    elixir: Math.round(32 + level * 16 + level * level * 0.7),
    gold: Math.round(28 + level * 14),
  };
}

export function getStarUpCost(stars: number): { shards: number; gold: number } {
  const shardTable = [0, 20, 45, 80, 130];
  return {
    shards: shardTable[Math.min(4, Math.max(1, stars))],
    gold: stars * 220,
  };
}

export function getBreakthroughCost(realm: number): { spiritStone: number; gold: number; reqLevel: number } {
  const stones = [3, 6, 12, 20];
  const reqLevels = [10, 20, 30, 40];
  const idx = Math.min(3, Math.max(0, realm));
  return {
    spiritStone: stones[idx],
    gold: (idx + 1) * 300,
    reqLevel: reqLevels[idx],
  };
}

export function getSkillUpCost(skillLv: number): { scroll: number; gold: number } {
  return {
    scroll: skillLv * 3,
    gold: skillLv * 240,
  };
}

export function computeDeityStats(owned: OwnedDeity): ComputedStats {
  const def = DEITIES[owned.id];
  if (!def) {
    return { hp: 1000, atk: 120, def: 80, spd: 100, crit: 0.15, critDmg: 1.5, power: 500 };
  }
  const lvScale = 1 + (owned.level - 1) * 0.088;
  const starScale = 1 + (owned.stars - 1) * 0.14;
  const realmScale = 1 + owned.realm * 0.16;
  const mult = lvScale * starScale * realmScale;

  const hp = Math.round(def.baseStats.hp * mult);
  const atk = Math.round(def.baseStats.atk * mult);
  const armor = Math.round(def.baseStats.def * (1 + (owned.level - 1) * 0.068) * starScale * realmScale);
  const spd = Math.round(def.baseStats.spd + owned.realm * 3 + (owned.stars - 1) * 2);
  const crit = Math.min(0.85, def.baseStats.crit + (owned.stars - 1) * 0.025 + owned.realm * 0.015);
  const critDmg = def.baseStats.critDmg + (owned.stars - 1) * 0.06 + (owned.skillLv - 1) * 0.04;
  const power = Math.round(hp * 0.45 + atk * 3.8 + armor * 2.4 + spd * 2 + owned.skillLv * 85);

  return { hp, atk, def: armor, spd, crit, critDmg, power };
}

export function levelUpDeity(save: SaveSlotData, deityId: string, count = 1): { ok: boolean; msg: string } {
  const owned = save.roster[deityId];
  if (!owned) return { ok: false, msg: '未拥有该神将' };
  let upgraded = 0;
  for (let i = 0; i < count; i++) {
    const cap = getLevelCap(owned.realm);
    if (owned.level >= cap) {
      return {
        ok: upgraded > 0,
        msg: upgraded > 0 ? `升至 Lv.${owned.level}（已达${REALM_NAMES[owned.realm]}上限，请境界突破）` : `已达${REALM_NAMES[owned.realm]}上限(Lv.${cap})，需先突破境界`,
      };
    }
    const cost = getLevelUpCost(owned.level);
    if (save.elixir < cost.elixir || save.gold < cost.gold) {
      return {
        ok: upgraded > 0,
        msg: upgraded > 0 ? `升至 Lv.${owned.level}（灵气丹或金币不足）` : `灵气丹(需${cost.elixir})或金币(需${cost.gold})不足`,
      };
    }
    save.elixir -= cost.elixir;
    save.gold -= cost.gold;
    owned.level += 1;
    upgraded += 1;
  }
  return { ok: true, msg: `${DEITIES[deityId].name} 升至 Lv.${owned.level}！` };
}

export function starUpDeity(save: SaveSlotData, deityId: string): { ok: boolean; msg: string } {
  const owned = save.roster[deityId];
  if (!owned) return { ok: false, msg: '未拥有该神将' };
  if (owned.stars >= 5) return { ok: false, msg: '已达满星(5★)' };
  const cost = getStarUpCost(owned.stars);
  if (owned.shards < cost.shards || save.gold < cost.gold) {
    return { ok: false, msg: `神魂碎片(需${cost.shards})或金币(需${cost.gold})不足` };
  }
  owned.shards -= cost.shards;
  save.gold -= cost.gold;
  owned.stars += 1;
  return { ok: true, msg: `${DEITIES[deityId].name} 升星成功 → ${owned.stars}★！` };
}

export function breakthroughDeity(save: SaveSlotData, deityId: string): { ok: boolean; msg: string } {
  const owned = save.roster[deityId];
  if (!owned) return { ok: false, msg: '未拥有该神将' };
  if (owned.realm >= 4) return { ok: false, msg: '已臻大罗金仙圆满' };
  const cost = getBreakthroughCost(owned.realm);
  if (owned.level < cost.reqLevel) {
    return { ok: false, msg: `需先升至 Lv.${cost.reqLevel} 方可突破` };
  }
  if (save.spiritStone < cost.spiritStone || save.gold < cost.gold) {
    return { ok: false, msg: `先天灵石(需${cost.spiritStone})或金币(需${cost.gold})不足` };
  }
  save.spiritStone -= cost.spiritStone;
  save.gold -= cost.gold;
  owned.realm += 1;
  return { ok: true, msg: `${DEITIES[deityId].name} 突破至【${REALM_NAMES[owned.realm]}】！` };
}

export function upgradeSkillDeity(save: SaveSlotData, deityId: string): { ok: boolean; msg: string } {
  const owned = save.roster[deityId];
  if (!owned) return { ok: false, msg: '未拥有该神将' };
  if (owned.skillLv >= 5) return { ok: false, msg: '道法技能已满级(Lv.5)' };
  const cost = getSkillUpCost(owned.skillLv);
  if (save.scroll < cost.scroll || save.gold < cost.gold) {
    return { ok: false, msg: `道法残卷(需${cost.scroll})或金币(需${cost.gold})不足` };
  }
  save.scroll -= cost.scroll;
  save.gold -= cost.gold;
  owned.skillLv += 1;
  return { ok: true, msg: `${DEITIES[deityId].name} 技能研习至 Lv.${owned.skillLv}！` };
}

export function getFormationPower(save: SaveSlotData): number {
  let total = 0;
  for (const id of save.formation) {
    if (id && save.roster[id]) {
      total += computeDeityStats(save.roster[id]).power;
    }
  }
  return total;
}
