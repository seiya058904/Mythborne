import { getSkillMultiplier, REALM_NAMES } from '../data/deities';
import { getTreasureActiveMultiplier, getTreasurePassiveValue, TREASURES } from '../data/treasures';
import type { OwnedDeity, OwnedTreasure, SaveSlotData } from '../types';
import type { Collection } from './loadout';
import {
  breakthroughDeity, computeDeityStats, getBreakthroughCost, getLevelCap, getLevelUpCost,
  getSkillUpCost, getStarUpCost, getTreasurePower, getTreasureRefineCost, getTreasureUpgradeCost,
  levelUpDeity, refineTreasure, starUpDeity, upgradeSkillDeity, upgradeTreasureLevel,
} from './progression';

export const ingredients = { elixir: '灵气丹', gold: '金', spiritStone: '灵石', essence: '精粹', scroll: '残卷', shards: '碎片' };
type Currency = keyof typeof ingredients;
type Expense = Partial<Record<Currency, number>>;
export type GrowthAction = 'level' | 'five' | 'star' | 'realm' | 'skill' | 'forge' | 'refine';
export type GrowthOption = {
  key: GrowthAction;
  title: string;
  major: boolean;
  count: number;
  costs: Array<{ currency: Currency; total: number; held: number }>;
  reason: string;
  next: string;
};
export interface Gain {
  label: string;
  before: number;
  after: number;
  percent?: boolean;
}

export function growthOptions(s: SaveSlotData, kind: Collection, id: string): GrowthOption[] {
  const item = kind === 'deity' ? s.roster[id] : kind === 'treasure' ? s.treasures[id] : null;
  if (!item) return [];
  function quote(key: GrowthAction, title: string, price: Expense, next: string, locked = '', count = 1): GrowthOption {
    const costs = (Object.keys(ingredients) as Currency[]).flatMap(currency => {
      const total = price[currency];
      return total ? [{ currency, total, held: currency === 'shards' ? item!.shards : s[currency] }] : [];
    });
    const missing = costs.filter(c => c.total > c.held).map(c => `${ingredients[c.currency]}缺${c.total - c.held}`);
    return { key, count, title, costs, next, major: ['star','realm','refine'].includes(key), reason: locked || missing.join('、') };
  }
  const n = item.level;
  if ('refine' in item) {
    const r = item.refine;
    return [
      n === 20 ? quote('forge', '祭炼', {}, '', '已满级') : quote('forge', '祭炼', getTreasureUpgradeCost(n), `${n} → ${n+1} 级`),
      r === 5 ? quote('refine', '精炼', {}, '', '已满阶') : quote('refine', '精炼', getTreasureRefineCost(r), `${r} → ${r+1} 阶`),
    ];
  }
  const { realm, skillLv: lv, stars } = item;
  const cap = getLevelCap(realm);
  const result = [
    n >= cap ? quote('level', '升级', {}, '', realm < 4 ? '先突破境界' : '已满级') :
      quote('level', '升级', getLevelUpCost(n), `${n} → ${n+1} 级`),
  ];
  // Quote only affordable steps; the action and its receipt use that same count.
  const sum = { gold: 0, elixir: 0 };
  let steps = 0;
  for (; steps < 5 && n + steps < cap; steps++) {
    const cost = getLevelUpCost(n + steps);
    if (sum.gold + cost.gold > s.gold || sum.elixir + cost.elixir > s.elixir) break;
    sum.gold += cost.gold;
    sum.elixir += cost.elixir;
  }
  // Preserve the action and the position of every tab even when a purchase
  // exhausts the budget. Another tap must never buy a different resource.
  if (steps > 1) result.push(quote('five', `升 ${steps} 级`, sum, `${n} → ${n+steps} 级`, '', steps));
  else result.push(quote('five', '连升', {}, '', n >= cap ? result[0].reason :
    cap-n===1 ? '距上限仅差 1 级，请选择升级' : '连升至少需要 2 级的丹药和金币'));
  const { reqLevel, ...price } = getBreakthroughCost(realm);
  result.push(
    realm === 4 ? quote('realm', '突破', {}, '', '已至化境') :
      quote('realm', '突破', price, REALM_NAMES[realm+1], n < reqLevel ? `需升至 ${reqLevel} 级` : ''),
    stars === 5 ? quote('star', '升星', {}, '', '已满星') :
      quote('star', '升星', getStarUpCost(stars), `${stars} → ${stars+1} 星`),
    lv === 5 ? quote('skill', '研习', {}, '', '已满级') :
      quote('skill', '研习', getSkillUpCost(lv), `道法 ${lv} → ${lv+1} 级`),
  );
  return result;
}

export function availableGrowth(s: SaveSlotData, kind: Collection, id: string): string[] {
  return growthOptions(s, kind, id).filter(o => !o.reason && o.key !== 'five').map(o => o.title);
}

/** Unknown actions fall back only on entering the screen. A chosen action,
 * including a newly locked one, always stays visible after the inventory changes. */
export function growthSelection(options:GrowthOption[],selected:GrowthAction|null) {
  return options.find(o=>o.key===selected) ?? options.find(o=>!o.reason) ?? options[0];
}

function deityGains(a: OwnedDeity, b: OwnedDeity): Gain[] {
  const old = computeDeityStats(a), next = computeDeityStats(b);
  const labels = { power: '战力', hp: '气血', atk: '攻击', def: '防御', spd: '速度', crit: '暴击', critDmg: '暴伤' };
  const gains: Gain[] = (Object.keys(labels) as Array<keyof typeof labels>).map(k => ({
    label: labels[k], before: old[k], after: next[k], percent: k === 'crit' || k === 'critDmg',
  }));
  gains.push({ label: '等级上限', before: getLevelCap(a.realm), after: getLevelCap(b.realm) },
    { label: '道法倍率', before: getSkillMultiplier(a.skillLv), after: getSkillMultiplier(b.skillLv), percent: true });
  return gains;
}

function treasureGains(a: OwnedTreasure, b: OwnedTreasure): Gain[] {
  const def = TREASURES[a.id];
  const gains: Gain[] = [
    { label: '战力', before: getTreasurePower(a), after: getTreasurePower(b) },
    { label: '被动', before: getTreasurePassiveValue(def, a.level, a.refine),
      after: getTreasurePassiveValue(def, b.level, b.refine), percent: true },
  ];
  if (def.active.power || def.active.healMaxHpRatio || def.active.shieldMaxHpRatio) {
    gains.push({ label: '主动倍率', before: getTreasureActiveMultiplier(a.level, a.refine),
      after: getTreasureActiveMultiplier(b.level, b.refine), percent: true });
  }
  return gains;
}

function simulateGrowth(s:SaveSlotData, kind:Collection, id:string, option:GrowthOption) {
  const {key}=option;
  const draft = { ...s };
  if (kind === 'deity') draft.roster = { ...s.roster, [id]: { ...s.roster[id] } };
  else draft.treasures = { ...s.treasures, [id]: { ...s.treasures[id] } };
  const fn = { level: levelUpDeity, five: levelUpDeity, star: starUpDeity, realm: breakthroughDeity,
    skill: upgradeSkillDeity, forge: upgradeTreasureLevel, refine: refineTreasure }[key];
  const outcome = fn(draft, id, option.count);
  if (!outcome.ok) return null;
  const gains = (kind === 'deity' ? deityGains(s.roster[id], draft.roster[id]) :
    treasureGains(s.treasures[id], draft.treasures[id])).filter(g => g.before !== g.after);
  return { option, draft, gains };
}

export function forecastGrowth(s: SaveSlotData, kind: Collection, id: string, key: GrowthAction): Gain[] {
  const option=growthOptions(s,kind,id).find(o=>o.key===key);
  if (!option?.next) return [];
  if (!option.reason) return simulateGrowth(s,kind,id,option)?.gains ?? [];
  // Insufficient funds affect the estimate only. Never return this preview copy.
  const preview={...s};
  for (const c of option.costs) {
    if (c.held>=c.total) continue;
    if (c.currency!=='shards') preview[c.currency]=c.total;
    else if(kind==='deity') preview.roster={...s.roster,[id]:{...s.roster[id],shards:c.total}};
    else preview.treasures={...s.treasures,[id]:{...s.treasures[id],shards:c.total}};
  }
  return simulateGrowth(preview,kind,id,option)?.gains ?? [];
}

/** Re-price against the live slot. An earlier forecast cannot authorize a debit. */
export function planGrowth(s: SaveSlotData, kind: Collection, id: string, key: GrowthAction) {
  const option=growthOptions(s,kind,id).find(o=>o.key===key);
  if (!option || option.reason) return null;
  return simulateGrowth(s,kind,id,option);
}
