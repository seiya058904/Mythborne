import { ASCENSIONS, deityAspect } from '../data/apotheosis';
import { AWAKENING_GIFTS } from '../data/ascendantSkills';
import { CAMPAIGN_STAGES } from '../data/campaign';
import { DEITIES, getSkillDescription, getSkillMultiplier, DEITY_PATH_INFO, ELEMENT_INFO, FACTION_INFO, PLAYABLE_DEITY_IDS, STAGE_COMPANIONS, REALM_NAMES } from '../data/deities';
import { ALL_SCROLL_IDS, formatScrollUnlockSource, SCROLL_CATEGORY_INFO, SECRET_SCROLLS } from '../data/scrolls';
import { ALL_TREASURE_IDS, computeResonance, getTreasureActiveMultiplier, getTreasureActiveDescription, formatTreasurePassiveValue, TREASURES, TREASURE_TIER_INFO } from '../data/treasures';
import { computeSynergies, getFormationDetails, getGuardianDetails, getTeamTreasurePassive, type TreasureLoadout } from '../engine/battleSummaryHelpers';
import { availableGrowth } from '../engine/growth';
import { MAX_HEROES, MAX_RELICS } from '../engine/limits';
import { hasCard, slotNames, slotsOf, type Collection } from '../engine/loadout';
import { cardPower } from '../engine/power';
import { computeDeityStats, growthCap } from '../engine/progression';
import type { GlEngine } from '../render/glEngine';
import type { PathType, SaveSlotData, SkillSpec } from '../types';
import { fmt, icon, percent } from './insignia';
import { sprite } from './ornament';

export const roleName = { tank: '守御', warrior: '战将', assassin: '奇袭', mage: '术士', support: '辅助' };
export const kindLabel = { deity: '神将', treasure: '灵宝', scroll: '秘卷' };
export const wornLabel = { deity: '上阵', treasure: '装备', scroll: '入库' };
export const allIds = { deity: PLAYABLE_DEITY_IDS, treasure: ALL_TREASURE_IDS, scroll: ALL_SCROLL_IDS };
export function cardName(kind: Collection, id: string | null) {
  if (!id) return '空位';
  return (kind === 'deity' ? DEITIES : kind === 'treasure' ? TREASURES : SECRET_SCROLLS)[id]?.name ?? '未知';
}

export function companionStage(id:string) {
  return Object.keys(STAGE_COMPANIONS).find(stage=>STAGE_COMPANIONS[stage]===id);
}

export function portrait(gl: GlEngine, kind: Collection, id: string, form:'card'|'relic'='card', awakened=false) {
  if (kind === 'scroll') {
    const s = SECRET_SCROLLS[id];
    const prop = gl.propFrames[`prop_scroll_${id}`] ?? gl.propFrames[s.arraySpec?.propId ?? s.propId ?? ''];
    return prop ? `<i class="artwork" style="${sprite(prop)}"></i>` :
      `<i class="artwork manuscript" style="color:${SCROLL_CATEGORY_INFO[s.category].color}">${icon('scroll')}<b>${s.name[0]}</b></i>`;
  }
  const style = kind === 'deity' ? sprite(gl.cardFrames[deityAspect(id,awakened).artId], 'cards') :
    sprite(gl.treasureFrames[TREASURES[id].artId+(form==='relic'?'_icon':'')], 'treasures');
  const canvas=kind==='deity'
    ? `<canvas aria-hidden="true" data-portrait="${deityAspect(id,awakened).artId}" width="0" height="0"></canvas>`:'';
  return `<i class="artwork${awakened?' awakened':''}" style="${style}">${canvas}</i>`;
}

export function entry(s: SaveSlotData, kind: Collection, id: string) {
  const owned = hasCard(s, kind, id);
  const slot = slotsOf(s,kind).indexOf(id);
  const where = slotNames[kind][slot] ?? '';
  const common = { id, kind, awakened:kind==='deity' && !!s.roster[id]?.awakened, name: cardName(kind,id), slot, owned, where, upgrades: availableGrowth(s,kind,id) };
  if (kind === 'deity') {
    const d = DEITIES[id], o = s.roster[id], tier = deityAspect(id,o?.awakened), star=ASCENSIONS[id], gift=AWAKENING_GIFTS[id];
    const path = DEITY_PATH_INFO[d.path].name;
    const faction = FACTION_INFO[d.faction].name;
    const role = roleName[d.role], element = ELEMENT_INFO[d.element].name;
    // The draw pool and battle stat curves keep the birth rarity. Only
    // the register orders painted forms above unawakened cards of that rank.
    const rank=tier.finish==='iridescent'?6:tier.finish==='primordial'?5:tier.finish==='gilt'?3.5:tier.rarity;
    return { ...common, tier: tier.tier, rank, color: tier.color, group: path, faction, role,
      tags: [tier.tier,path,element,role,faction], subtitle: tier.title, level: o?.level ?? 0, grade: o?.stars ?? 0,
      power: cardPower(s,'deity',id).total, caption: o ? `${REALM_NAMES[o.realm]} · ${o.level} / ${growthCap('deity')} 级` : '未收录 · 初始属性',
      keywords: [star.title,star.ordeal,star.gift,gift.name,gift.desc,d.title,d.lore,role,element,d.basic.name,d.basic.desc,d.ultimate.name,d.ultimate.desc,d.exclusive.skill.name,d.exclusive.skill.desc,d.passive.name,d.passive.desc],
    };
  }
  if (kind === 'treasure') {
    const t = TREASURES[id], o = s.treasures[id], tier = TREASURE_TIER_INFO[t.tier];
    const path = DEITY_PATH_INFO[t.path].name;
    return { ...common, tier: tier.shortName, rank: tier.rank, color: tier.accentColor, group: path, faction: '', role: '',
      tags: [tier.name,path,...(t.isMerit ? ['功德'] : [])], subtitle: t.subtitle, level: o?.level ?? 0, grade: o?.refine ?? 0,
      power: cardPower(s,'treasure',id).total, caption: o ? `炼阶 ${o.refine} 阶 · ${o.level} / 20 级` : '未收录 · 基础属性',
      keywords: [t.subtitle,t.lore,t.activeName,t.activeDesc,t.passiveName,t.passiveDesc,t.active.summary],
    };
  }
  const sc = SECRET_SCROLLS[id], cat = SCROLL_CATEGORY_INFO[sc.category];
  const unlockCaption = formatScrollUnlockSource(sc.unlockSource).replace(/无尽试炼第\s*(\d+)\s*层/, '无尽试炼第 $1 重');
  return { ...common, tier: `${sc.cost} 灵力`, rank: sc.cost, color: cat.color, group: cat.shortName, faction: '', role: '',
    tags: [cat.name, sc.reusable ? '可循环' : '本场消耗'], subtitle: sc.shortTag, level: 0, grade: 0, power: cardPower(s,'scroll',id).total,
    caption: unlockCaption, keywords: [sc.desc,sc.shortTag] };
}

export type Entry = ReturnType<typeof entry>;
export interface Capability { title: string; name: string; desc: string; detail?: string; extra?: string; scaled?: boolean }
export type Stat = [string, number, string?];
export interface Sheet { stats: Stat[]; skills: Capability[]; lore: string; source: string }

export function skillDetail(skill: SkillSpec, scale: number) {
  const lines: string[] = [];
  if (skill.power) lines.push(`伤害 ${percent(scale * skill.power)} 攻击`);
  if (skill.secondaryPower != null) lines.push(`次要目标 ${percent(scale * skill.secondaryPower)} 攻击`);
  if (skill.healRatio) lines.push(`治疗 ${percent(scale * skill.healRatio)} 攻击`);
  if (skill.shieldRatio) lines.push(`护盾 ${percent(scale * skill.shieldRatio)} 攻击`);
  if (skill.selfHealMaxHpRatio) lines.push(`自疗 ${percent(scale*skill.selfHealMaxHpRatio)} 气血`);
  if (skill.selfShieldMaxHpRatio) lines.push(`自身护盾 ${percent(scale*skill.selfShieldMaxHpRatio)} 气血`);
  return lines.join(' · ');
}
const cycle = (cost: number, reusable?: boolean) => `${cost} 灵力 · ${reusable ? '可循环' : '本场消耗'}`;

function treasureLoadout(s: SaveSlotData): TreasureLoadout {
  const equippedTreasureIds = [...new Set((s.equippedTreasures || []).slice(0, MAX_RELICS)
    .filter((id): id is string => !!id && !!TREASURES[id]?.active))];
  const equippedTreasureLevels: Record<string, { level: number; refine: number }> = {};
  for (const tid of equippedTreasureIds) {
    const owned = s.treasures?.[tid];
    equippedTreasureLevels[tid] = { level: owned?.level ?? 1, refine: owned?.refine ?? 1 };
  }
  return { equippedTreasureIds, equippedTreasureLevels };
}

/** Lightweight equivalent of pickBestArrayAnchor without spinning up createBattleState. */
function previewArrayAnchor(s: SaveSlotData, loadout: TreasureLoadout, preferredPath: PathType | 'any'): string | null {
  const resonance = computeResonance(loadout.equippedTreasureIds);
  const cycleMult = 1 + (getTeamTreasurePassive(loadout, 'primordial_cycle')?.val ?? 0);
  const seen = new Set<string>();
  const allies: Array<{ deityId: string; path: PathType; slot: number; maxHp: number; atk: number }> = [];
  for (let slot = 0; slot < MAX_HEROES; slot++) {
    const did = s.formation[slot];
    if (!did || seen.has(did)) continue;
    const def = DEITIES[did];
    if (!def?.playable) continue;
    seen.add(did);
    const owned = s.roster[did] || { id: did, level: 1, stars: 1, realm: 0, skillLv: 1 };
    const st = computeDeityStats(owned);
    const resHpMult = 1 + (resonance.perPathBonus[def.path]?.hpPct ?? 0);
    allies.push({ deityId: did, path: def.path, slot, maxHp: Math.round(st.hp * resHpMult * cycleMult), atk: st.atk });
  }
  if (!allies.length) return null;
  if (preferredPath === 'any') return allies.sort((a, b) => b.atk - a.atk || a.slot - b.slot)[0].deityId;
  const matching = allies.filter(u => u.path === preferredPath);
  const pool = matching.length ? matching : allies;
  return [...pool].sort((a, b) => {
    if (preferredPath === 'martial' && (a.slot < 3) !== (b.slot < 3)) return a.slot < 3 ? -1 : 1;
    return (b.maxHp + b.atk * 8) - (a.maxHp + a.atk * 8) || a.slot - b.slot;
  })[0].deityId;
}

const normalizeScrollTerm = (text: string) => text.replace(/元素反应/g, '五行反应');

export function sheet(s: SaveSlotData, k: Collection, id: string): Sheet {
  if (k === 'deity') {
    const d = DEITIES[id];
    const o = s.roster[id] ?? { id, realm: 0, level: 1, skillLv: 1, shards: 0, xp: 0, stars: 1 };
    const stats = computeDeityStats(o);
    const stage=companionStage(id);
    const stageName = stage ? CAMPAIGN_STAGES.find(v=>v.id===stage)?.name : '';
    const skill = (title: string, spec: SkillSpec, extra: string): Capability => ({
      title, name: spec.name, desc: getSkillDescription(spec,o.skillLv), detail: skillDetail(spec, getSkillMultiplier(o.skillLv)), extra, scaled: true,
    });
    return {
      stats: [['气血',stats.hp],['攻击',stats.atk],['防御',stats.def],['速度',stats.spd],
        ['暴击',stats.crit,percent(stats.crit)],['暴伤',stats.critDmg,percent(stats.critDmg)]],
      skills: [
        skill('普攻', d.basic, `回怒 ${d.basic.rageGain}`),
        skill('绝技', d.ultimate, `${d.ultimate.rageCost} 怒气`),
        skill('专属技', d.exclusive.skill, `${cycle(d.exclusive.cost,d.exclusive.reusable)} · 战力 ${fmt(cardPower(s,k,id).tactic)}`),
        { title: '被动', name: d.passive.name, desc: d.passive.desc, scaled: false },
        { title:o.awakened?'证道神通':'证道解锁',...AWAKENING_GIFTS[id], scaled: false },
        { title: '五行', name: ELEMENT_INFO[d.element].name, desc: ELEMENT_INFO[d.element].desc, scaled: false },
      ],
      lore: d.lore,
      source: stage ? `首通战役 ${stage}${stageName ? `「${stageName}」` : ''}免费入册。` : '前往「寻仙 · 寻神将」开启神将卷获得（重复自动转修为）。',
    };
  }
  if (k === 'treasure') {
    const t = TREASURES[id], a = t.active;
    const { level, refine } = s.treasures[id] ?? { level: 1, refine: 1 };
    const mult = getTreasureActiveMultiplier(level, refine);
    const passive = formatTreasurePassiveValue(t, level, refine);
    const lines: string[] = [];
    if (a.power) lines.push(`伤害 ${percent(a.power*mult)} 团队均攻`);
    if (a.healMaxHpRatio) lines.push(`治疗 ${percent(a.healMaxHpRatio*mult)} 气血`);
    if (a.shieldMaxHpRatio) lines.push(`护盾 ${percent(a.shieldMaxHpRatio*mult)} 气血`);
    const skills: Capability[] = [
      { title: '宝术', name: t.activeName, desc: getTreasureActiveDescription(t,level,refine), detail: lines.join(' · '), extra: `${cycle(a.cost,a.reusable)} · 战力 ${fmt(cardPower(s,k,id).tactic)}`, scaled: true },
      { title: '被动', name: t.passiveName, desc: t.passiveDesc, detail: passive, scaled: false },
    ];
    return { stats: [['灵力',a.cost],['等级',level],['炼阶',refine,`${refine} 阶`]], skills, lore: t.lore, source: '前往「寻仙 · 启灵宝」开启灵宝匣获得（重复自动转修为）。' };
  }
  const sc = SECRET_SCROLLS[id], a = sc.arraySpec;
  const loadout = treasureLoadout(s);
  const g = getGuardianDetails(loadout, id);
  const skills: Capability[] = [{ title: SCROLL_CATEGORY_INFO[sc.category].shortName, name: sc.name,
    desc: g ? '先伏置，满足条件时自动触发。同一时间只能伏置一张护法。' : normalizeScrollTerm(sc.desc), extra: cycle(sc.cost, sc.reusable), scaled: true }];
  if (a) {
    const anchorId = previewArrayAnchor(s, loadout, a.preferredPath);
    const detail = getFormationDetails(loadout, id)!;
    skills[0].desc='布阵即生效，主动换阵或自然到期均不会反噬。';
    skills.push({ title:'全队', name:'阵中增益', desc:normalizeScrollTerm(detail.teamBonusDesc), extra: `${detail.duration} 轮`, scaled: true },
      { title:'阵眼', name: anchorId ? `预计 · ${DEITIES[anchorId].name}` : '暂无人选', desc:normalizeScrollTerm(detail.anchorBonusDesc),
        extra: a.preferredPath === 'any' ? '不限道途（攻击最高优先）' : `优先${DEITY_PATH_INFO[a.preferredPath].name}`,
        detail: '按出牌时的存活神将选定，阵眼获得自身气血上限 14% 的护盾。', scaled: true },
      { title:'破阵', name:'阵眼倒下或被破阵', desc:normalizeScrollTerm(detail.backlashDesc), scaled: false });
  }
  if (g) skills.push({ title:'伏置', name:'触发条件', desc:normalizeScrollTerm(g.triggerDesc), extra:'', scaled: false },
    { title:'应变', name:'触发效果', desc:normalizeScrollTerm(g.effectDesc), extra:'', scaled: true },
    { title:'首领', name:'首领应对', desc:normalizeScrollTerm(g.bossFallbackDesc), extra:'', scaled: true });
  return { stats: [['灵力', sc.cost]], skills, lore: '',
    source: formatScrollUnlockSource(sc.unlockSource).replace(/无尽试炼第\s*(\d+)\s*层/, '无尽试炼第 $1 重') };
}

export function deckCost(s: SaveSlotData) {
  const list = [
    ...s.formation.flatMap(id => id ? [DEITIES[id].exclusive.cost] : []),
    ...s.equippedTreasures.flatMap(id => id ? [TREASURES[id].active.cost] : []),
    ...s.deckScrolls.map(id => SECRET_SCROLLS[id].cost),
  ];
  const sum = list.reduce((a,b) => a+b,0);
  return { size: list.length, average: list.length ? Math.round(100*sum/list.length)/100 : 0, cheap: list.filter(v => v <= 1).length };
}

export function lineupSummary(s: SaveSlotData, kind: Collection) {
  const deck = deckCost(s);
  if (kind === 'scroll') return `${deck.size} 张 · 均耗 ${fmt(deck.average)} 灵力 · 低费 ${deck.cheap} 张`;

  if (kind === 'treasure') return computeResonance(s.equippedTreasures).title;
  const syn = computeSynergies(s.formation.filter((id): id is string => !!id));
  return `${syn.filter(v => v.tier).map(v => v.name+v.count).join('、') || '尚无羁绊'}`;
}
