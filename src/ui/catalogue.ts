import { ASCENSIONS, deityAspect } from '../data/apotheosis';
import { AWAKENING_GIFTS } from '../data/ascendantSkills';
import { CAMPAIGN_STAGES } from '../data/campaign';
import { DEITIES, getSkillDescription, getSkillMultiplier, DEITY_PATH_INFO, ELEMENT_INFO, FACTION_INFO, PLAYABLE_DEITY_IDS, STAGE_COMPANIONS, REALM_NAMES } from '../data/deities';
import { ALL_SCROLL_IDS, formatScrollUnlockSource, SCROLL_CATEGORY_INFO, SECRET_SCROLLS } from '../data/scrolls';
import { ALL_TREASURE_IDS, computeResonance, getTreasureActiveMultiplier, getTreasureActiveDescription, formatTreasurePassiveValue, TREASURES, TREASURE_TIER_INFO } from '../data/treasures';
import { computeSynergies, createBattleState, getFormationDetails, getGuardianDetails, pickBestArrayAnchor } from '../engine/battleEngine';
import { availableGrowth } from '../engine/growth';
import { hasCard, slotNames, slotsOf, type Collection } from '../engine/loadout';
import { cardPower } from '../engine/power';
import { computeDeityStats, growthCap } from '../engine/progression';
import type { GlEngine } from '../render/glEngine';
import type { SaveSlotData, SkillSpec } from '../types';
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
      power: cardPower(s,'deity',id).total, caption: o ? `${REALM_NAMES[o.realm]} · ${o.level} / ${growthCap('deity')} 级` : '基础属性',
      keywords: [star.title,star.ordeal,star.gift,gift.name,gift.desc,d.title,d.lore,role,element,d.basic.name,d.basic.desc,d.ultimate.name,d.ultimate.desc,d.exclusive.skill.name,d.exclusive.skill.desc,d.passive.name,d.passive.desc],
    };
  }
  if (kind === 'treasure') {
    const t = TREASURES[id], o = s.treasures[id], tier = TREASURE_TIER_INFO[t.tier];
    const path = DEITY_PATH_INFO[t.path].name;
    return { ...common, tier: tier.shortName, rank: tier.rank, color: tier.accentColor, group: path, faction: '', role: '',
      tags: [tier.name,path,...(t.isMerit ? ['功德'] : [])], subtitle: t.subtitle, level: o?.level ?? 0, grade: o?.refine ?? 0,
      power: cardPower(s,'treasure',id).total, caption: o ? `${o.refine} 阶 · ${o.level} / 20 级` : '基础属性',
      keywords: [t.subtitle,t.lore,t.activeName,t.activeDesc,t.passiveName,t.passiveDesc,t.active.summary],
    };
  }
  const sc = SECRET_SCROLLS[id], cat = SCROLL_CATEGORY_INFO[sc.category];
  return { ...common, tier: `${sc.cost} 灵力`, rank: sc.cost, color: cat.color, group: cat.shortName, faction: '', role: '',
    tags: [cat.name, sc.reusable ? '可循环' : '本场消耗'], subtitle: sc.shortTag, level: 0, grade: 0, power: cardPower(s,'scroll',id).total,
    caption: formatScrollUnlockSource(sc.unlockSource), keywords: [sc.desc,sc.shortTag] };
}

export type Entry = ReturnType<typeof entry>;
export interface Capability { title: string; name: string; desc: string; detail?: string; extra?: string }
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

export function sheet(s: SaveSlotData, k: Collection, id: string): Sheet {
  if (k === 'deity') {
    const d = DEITIES[id];
    const o = s.roster[id] ?? { id, realm: 0, level: 1, skillLv: 1, shards: 0, xp: 0, stars: 1 };
    const stats = computeDeityStats(o);
    const stage=companionStage(id);
    const skill = (title: string, spec: SkillSpec, extra: string): Capability => ({
      title, name: spec.name, desc: getSkillDescription(spec,o.skillLv), detail: skillDetail(spec, getSkillMultiplier(o.skillLv)), extra,
    });
    return {
      stats: [['气血',stats.hp],['攻击',stats.atk],['防御',stats.def],['速度',stats.spd],
        ['暴击',stats.crit,percent(stats.crit)],['暴伤',stats.critDmg,percent(stats.critDmg)]],
      skills: [
        skill('常规', d.basic, `回怒 ${d.basic.rageGain}`),
        skill('绝技', d.ultimate, `${d.ultimate.rageCost} 怒气`),
        skill('专属', d.exclusive.skill, `${cycle(d.exclusive.cost,d.exclusive.reusable)} · 战力 ${fmt(cardPower(s,k,id).tactic)}`),
        { title: '被动', name: d.passive.name, desc: d.passive.desc },
        { title:o.awakened?'证道':'证道后',...AWAKENING_GIFTS[id] },
        { title: '五行', name: ELEMENT_INFO[d.element].name, desc: ELEMENT_INFO[d.element].desc },
      ],
      lore: d.lore, source: stage ? `首通 ${stage} · ${CAMPAIGN_STAGES.find(v=>v.id===stage)?.name} 后入阵。` : '前往寻仙开启神将卷。',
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
    const skills = [
      { title: '主动', name: t.activeName, desc: getTreasureActiveDescription(t,level,refine), detail: lines.join(' · '), extra: `${cycle(a.cost,a.reusable)} · 战力 ${fmt(cardPower(s,k,id).tactic)}` },
      { title: '被动', name: t.passiveName, desc: t.passiveDesc, detail: passive },
    ];
    return { stats: [['灵力',a.cost],['等级',level],['品阶',refine]], skills, lore: t.lore, source: '前往寻仙开启灵宝匣。' };
  }
  const sc = SECRET_SCROLLS[id], a = sc.arraySpec;
  const { state } = createBattleState(CAMPAIGN_STAGES[0], s, 1);
  const g = getGuardianDetails(state,id);
  const skills: Capability[] = [{ title: SCROLL_CATEGORY_INFO[sc.category].shortName, name: sc.name,
    desc: g ? '先伏置，满足条件时自动触发。一次只能伏置一张护法。' : sc.desc, extra: cycle(sc.cost, sc.reusable) }];
  if (a) {
    const anchor = pickBestArrayAnchor(state,'player',a.preferredPath);
    const detail = getFormationDetails(state,id)!;
    skills[0].desc='布阵即生效，主动换阵或自然到期均不会反噬。';
    skills.push({ title:'全队', name:'阵中增益', desc:detail.teamBonusDesc, extra: `${detail.duration} 轮` },
      { title:'阵眼', name: anchor ? `预计 · ${DEITIES[anchor.deityId].name}` : '暂无人选', desc:detail.anchorBonusDesc,
        extra: a.preferredPath === 'any' ? '不限道途' : `优先${DEITY_PATH_INFO[a.preferredPath].name}`,
        detail: '按出牌时的存活神将选定，阵眼获得自身气血上限 14% 的护盾。' },
      { title:'破阵', name:'阵眼倒下或被破阵', desc:detail.backlashDesc });
  }
  if (g) skills.push({ title:'伏置', name:'触发条件', desc:g.triggerDesc, extra:'' },
    { title:'应变', name:'触发效果', desc:g.effectDesc, extra:'' },
    { title:'首领', name:'首领应对', desc:g.bossFallbackDesc, extra:'' });
  return { stats: [['灵力', sc.cost]], skills, lore: '', source: formatScrollUnlockSource(sc.unlockSource) };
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
