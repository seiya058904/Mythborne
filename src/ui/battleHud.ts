import { DAO_REALMS } from '../data/daoRealm';
import { deityAspect } from '../data/apotheosis';
import { AWAKENING_GIFTS, BOSS_DRAIN_LIMIT, CREATION_MAX } from '../data/ascendantSkills';
import { awakeningGift, SWORD_DAMAGE_PERCENT, SWORD_DRAIN, DEITIES, DEMON, demonFury, DEITY_PATH_INFO, ELEMENT_INFO, getBattleSkillDescription, getPassiveDescription } from '../data/deities';
import { SECRET_SCROLLS } from '../data/scrolls';
import { TREASURES, formatTreasurePassiveValue } from '../data/treasures';
import { DUEL, duelPenetration, LINK, RESERVE } from '../engine/battleLinks';
import { HAND_LIMIT, PLAYS_PER_ROUND } from '../engine/handRules';
import { isDebuff } from '../engine/status';
import { THUNDER_START_ROUND, recoveryFactor, enemyAttackBonus, thunderRatio } from '../engine/limits';
import { BOND, hasBond } from '../engine/bonds';
import type { GlEngine } from '../render/glEngine';
import type { LifeTrail } from '../render/lifeTrail';
import type { ActiveArrayState, ActiveGuardianState, BattleState, BattleUnit, CardPlayPreview, CombatCardInstance, EnemyIntent, StageDef, StatusEffect, StatusKind } from '../types';
import { portrait } from './catalogue';
import { fmt, icon, jewel, seal, type Icon } from './insignia';
import { astrolabe, cloud } from './ornament';
import { layoutVars, type BattleLayout } from './battleLayout';
import { intentSummary, intentTargetLabel, lockLabels } from './battleIntent';
import { formatSkillText } from './richText';
import './battleHud.css';
import './battleSilk.css';
import './battleSheets.css';
import './battleVitals.css';

export type VisibleUnit = Pick<BattleUnit,'slot'|'alive'|'hp'|'maxHp'|'rage'|'bossPhase'|'creationStacks'|'swordWill'|'bastion'|'vitalityBonus'|'daoStacks'|'daoVitality'|'statuses'|'intent'|'plannedAction'> & {shield:number; demonCount?:number; demonReborn?:boolean};
export interface LiveEffects {
  playerArray:ActiveArrayState|null;
  enemyArray:ActiveArrayState|null;
  playerGuardian:ActiveGuardianState|null;
}
const names:Record<StatusKind,string>={
  lifesteal:'吸血',debuff_immunity:'清心',
  tailwind:'借风',kindling:'火引',sutra:'净衣',penance:'戒印',
  shield:'护盾',burn:'灼烧',shock:'感电',wet:'潮湿',stun:'眩晕',seal:'封法',taunt:'嘲讽',atk_up:'增攻',atk_down:'降攻',
  def_up:'护体',def_down:'破甲',spd_up:'加速',spd_down:'减速',crit_up:'会心',sword_mark:'剑印',weak_spot:'破绽',
  undying:'不屈',thorns:'荆棘',regen:'再生',heartlink:'补天契',duel:'斗痕',reserve:'蓄势',
};
// Show disabled actions and life-saving effects before routine modifiers. The
// shield has its own track. Keep equal priorities in application order.
const priority:Partial<Record<StatusKind,number>>={
  debuff_immunity:8,lifesteal:4,
  stun:10,seal:9,undying:8,sutra:8,heartlink:7,penance:7,kindling:7,duel:7,tailwind:6,reserve:6,taunt:5,sword_mark:5,weak_spot:4,burn:3,wet:3,shock:3,
};
function byPriority(a:StatusEffect,b:StatusEffect) {
  return (priority[b.kind]??0)-(priority[a.kind]??0);
}
const marks:Partial<Record<StatusKind,{short:string;max:number}>>={
  heartlink:{short:'契',max:LINK.max},duel:{short:'斗',max:DUEL.max},reserve:{short:'蓄',max:RESERVE.max},
};
function statusLabel(s:StatusEffect) {
  return names[s.kind]+(marks[s.kind]||s.stacks>1?` ${s.stacks}层`:'');
}
const statusIcons:Record<StatusKind,Icon>={
  lifesteal:'heart',debuff_immunity:'shield',
  tailwind:'speed',kindling:'spark',sutra:'shield',penance:'lock',
  shield:'shield',burn:'spark',shock:'spark',wet:'target',stun:'star',seal:'lock',taunt:'target',
  atk_up:'campaign',atk_down:'campaign',def_up:'shield',def_down:'campaign',spd_up:'speed',spd_down:'speed',
  crit_up:'spark',sword_mark:'campaign',weak_spot:'target',undying:'heart',thorns:'spark',regen:'plus',
  heartlink:'heart',duel:'campaign',reserve:'star',
};
function badgeText(s:StatusEffect) {
  const mark=marks[s.kind];
  return mark?mark.short+s.stacks:names[s.kind]+(s.stacks>1?s.stacks:'');
}
function statusBadge(s:StatusEffect,withIcon:boolean) {
  const mark=marks[s.kind];
  const rank=mark?(s.stacks>=mark.max?' charged':' mark'):s.kind==='stun'||s.kind==='seal'?' bound':'';
  return `<i class="${isDebuff(s.kind)?'bad':'good'}${rank}" aria-label="${statusLabel(s)}">${withIcon?icon(statusIcons[s.kind]):''}${badgeText(s)}</i>`;
}
// Count effects (not stacks) from the visible frame. Shield has its own meter.
// Heartlink is beneficial but persistent, so it is grouped here, not dispelled.
function statusGroups(statuses:StatusEffect[]) {
  const good:StatusEffect[]=[],bad:StatusEffect[]=[];
  for(const s of statuses) {
    if(s.kind==='shield') continue;
    (isDebuff(s.kind)?bad:good).push(s);
  }
  return [
    {tone:'good',name:'增益',list:good.sort(byPriority)},
    {tone:'bad',name:'减益',list:bad.sort(byPriority)},
  ].filter(g=>g.list.length);
}
type StageMetrics = { lane: number; pitch: number; laneVal: string; pitchVal: string; split: boolean; mini: boolean };
interface PlateRefs {
  stage: HTMLElement | null;
  signs: HTMLElement | null;
  creation: HTMLElement | null;
  statuses: HTMLElement | null;
  hpNum: HTMLElement | null;
  hpFill: HTMLElement | null;
  shieldFill: HTMLElement | null;
  rageFill: HTMLElement | null;
  echo: HTMLElement | null;
  ring: HTMLElement | null;
  daoRings: HTMLElement[] | null;
}
const stageMetrics = new WeakMap<HTMLElement, StageMetrics>();
const plateRefs = new WeakMap<HTMLElement, PlateRefs>();

function readStageMetrics(el: HTMLElement, refs?: PlateRefs): StageMetrics {
  let stage = refs?.stage ?? null;
  if (stage && !stage.isConnected) stage = null;
  if (!stage) {
    stage = el.closest<HTMLElement>('.skirmish');
    if (refs) refs.stage = stage;
  }
  const cached = stage ? stageMetrics.get(stage) : undefined;
  if (cached) return cached;
  const laneVal = stage?.style.getPropertyValue('--lane') || '';
  const pitchVal = stage?.style.getPropertyValue('--row-h') || '';
  return {
    lane: parseFloat(laneVal || '0'),
    pitch: parseFloat(pitchVal || '0'),
    laneVal,
    pitchVal,
    split: !!stage?.classList.contains('split'),
    mini: !!stage?.classList.contains('mini'),
  };
}

export function getPlateRing(el: HTMLElement): HTMLElement | null {
  return plateRefs.get(el)?.ring ?? el.querySelector<HTMLElement>('.bu-preview-ring');
}

// Use the same lane as the life plate. Never measure an animated card. Every
// update reserves both totals and tactical signs before fitting optional names.
function syncStatusBand(el:HTMLElement,u:BattleUnit,d:VisibleUnit,groups:ReturnType<typeof statusGroups>,anchor:boolean,m:StageMetrics,refs?:PlateRefs) {
  const { lane, pitch, split, mini } = m;
  const longName=mini&&DEITIES[u.deityId].name.length>3;
  const space=split?lane:Math.min(lane,pitch);
  const size=Math.max(lane<80?10:11,Math.min(32,Math.floor(space*.084)));
  const compact=lane<135;
  // Arial digits, full-width Chinese characters, padding and a one-pixel gap.
  const inset=lane<80?1:compact?3:Math.ceil(size*.28)+3;
  const cost=(text:string)=>Math.ceil((text.length-(text.match(/\d/g)?.length??0)*.43)*size)+inset;
  const name=d.demonCount?'魔威':d.daoStacks&&(u.deityId==='hongjun'||!d.creationStacks)?'天道':'造化';
  const life=name==='魔威'?d.demonCount:name==='天道'?d.daoStacks:d.creationStacks;
  const plan=u.team==='enemy'?d.intent?.isDanger?'危':'':d.plannedAction!=='basic'?acts[d.plannedAction]:'';
  let room=Math.floor(lane*.953)-3-(longName?14:0);
  for(const g of groups) room-=cost(g.name[0]+g.list.length);
  const flagCost=(short:boolean)=>(anchor?cost(short?'阵':'阵眼'):0)+(plan?cost(short?plan[0]:plan):0);
  const short=room<flagCost(false)+(life?cost(name+life):0);
  const creation=life?(short?name[0]:name)+life:'';
  const sideLife=!!life&&room<flagCost(true)+cost(creation);
  if(creation&&!sideLife) room-=cost(creation);
  const sideFlags=room<flagCost(true);
  room-=flagCost(short);
  el.style.setProperty('--tag-size',size+'px');
  el.classList.toggle('small-tags',lane<80);
  el.classList.toggle('long-name',!!longName);
  el.classList.toggle('side-life',sideLife);
  el.classList.toggle('side-flags',sideFlags);
  const glyph=!plan?'':u.team==='enemy'?'<span class="bu-intent danger" aria-label="危险预告">危</span>'
    :`<span class="bu-plan ${d.plannedAction}" aria-label="${plan}">${short?plan[0]:plan}</span>`;
  markup(refs?refs.signs:el.querySelector('.bu-signs'),`${anchor?`<span class="bu-anchor-pin" aria-label="阵眼">${short?'阵':'阵眼'}</span>`:''}${glyph}`);
  markup(refs?refs.creation:el.querySelector('.bu-creation'),life?`<i class="${life===(name==='造化'?CREATION_MAX:5)?'whole':''}" aria-label="${name}${life}层">${creation}</i>`:'');
  // Give each polarity a name first, resolving ties in favour of control.
  const selected=new Set<StatusEffect>();
  // Leave daylight between neighbouring ribbons. Never skip a higher
  // priority label merely because a lower priority one has fewer letters.
  room-=Math.floor(lane*.05);
  if(lane>=80&&!sideLife&&!sideFlags) for(let i=0;i<4;i++) {
    const next=groups.filter(g=>!i||selected.has(g.list[i-1])).map(g=>g.list[i]).filter(Boolean).sort(byPriority);
    for(const effect of next) {
      const width=cost(badgeText(effect));
      if(width>room) continue;
      selected.add(effect);
      room-=width;
    }
    if(!next.length||room<size*1.5) break;
  }
  const icons=lane>=144&&room>=selected.size*size*1.2;
  markup(refs?refs.statuses:el.querySelector('.bu-statuses'),groups.map(({tone,name,list})=>
    `<span class="bu-group ${tone}"><strong>${name[0]}${list.length}</strong>${list.filter(s=>selected.has(s)).map(s=>statusBadge(s,icons)).join('')}</span>`).join(''));
}
function sourceBreakdown(s:StatusEffect, state?:BattleState) {
  if (!state) return {};
  function owner(id:string) {
    const unit=state?.units.find(v=>v.uid===id);
    if(unit)return DEITIES[unit.deityId].name;
    return TREASURES[id]?.name??SECRET_SCROLLS[id]?.name??({guardian:'护法',array:'阵法',art:'神通',treasure:'灵宝'} as Record<string,string>)[id]??'战场';
  }
  const rows=s.sources?.map(p=>[p.sourceId,percent(p.value)+'%',p.turns] as const)
    ?? (s.kind==='shield'?s.shares?.map(p=>[p.sourceId,fmt(p.amount),p.turns??s.turns] as const):undefined)
    ?? s.burnLayers?.map(p=>[p.sourceId,'1 层',p.turns] as const);
  if(!rows?.length)return s.kind==='debuff_immunity'?{single:owner(s.sourceId)}:{};
  const capped=s.sources && s.sources.reduce((v,p)=>v+p.value,0)>s.value+1e-6;
  if(rows.length===1&&!capped&&rows[0][2]===s.turns)return {single:owner(rows[0][0])};
  return {more:`<details class="pact-rules"><summary>查看来源 · ${rows.length} 份${capped?' · 已达上限':''}<span class="pact-open">展开</span><span class="pact-close">收起</span></summary>
    <section>${rows.map(([id,amount,turns])=>`<p>${owner(id)}　<b>${amount}</b> · 余 ${turns} 轮</p>`).join('')}</section></details>`};
}

function statusDetail(s:StatusEffect,state?:BattleState) {
  const {kind,stacks,turns,value}=s;
  const family = (kind==='tailwind' || kind==='kindling') && state &&
    hasBond(state.playerSynergies, 'flame') && state.units.some(u => u.uid === s.sourceId && u.team === 'player');
  const mark=marks[kind];
  const label=mark?`${names[kind]} · ${stacks}/${mark.max} 层`:
    kind==='shield'?`护盾 ${fmt(value)}`:statusLabel(s);
  const term=kind==='heartlink'?'女娲在阵时生效，不可驱散':`余 ${turns} 轮`;
  let detail='';
  if(mark) {
    detail=kind==='heartlink'?`当前直伤 +${percent(stacks*LINK.bonus)}% · 每轮加 1 层`
      :kind==='duel'?`孙悟空后续直击此目标增伤 ${percent(stacks*DUEL.bonus)}%，无视 ${percent(duelPenetration(stacks))}% 防御。前两层每层无视 ${percent(DUEL.defPen)}%，3 层起无视 ${percent(duelPenetration(3))}%。可净化。`
      :`下次绝技或专属技的直伤、按攻击计算的治疗与护盾 +${percent(stacks*RESERVE.bonus)}%（出招消耗，可驱散）。`;
  } else switch (kind) {
    case 'tailwind': detail=`下次出招，点燃首个命中后存活的敌人和同列另一敌，持续 2 轮。${family?'火焰山多点燃 1 人。':''}可驱散`; break;
    case 'kindling': detail=`施印者的队友出招命中后，消印并额外引爆已有灼烧，不缩短持续时间。${family?'火焰山引爆伤害 +'+BOND.ignition+'%。':''}可净化`; break;
    case 'sutra': detail='抵挡 1 次敌将施加的减益，消耗后给施术者附加戒印。无法抵挡戒印，可驱散'; break;
    case 'penance': detail=`下次受招式命中时消印，攻击者驱散 1 个增益并窃取至多 25 点怒气。首领每轮最多被削减 ${BOSS_DRAIN_LIMIT} 点怒气。可净化`; break;
    case 'lifesteal': detail=`按招式实际扣血的 ${percent(value)}% 回血。护盾、过量、反击、反伤、追击及持续伤害不计`; break;
    case 'debuff_immunity': detail='本轮免疫减益，已有阵法压制不解除'; break;
    case 'stun': detail='无法行动'; break;
    case 'seal': detail='无法施放绝技与专属技'; break;
    case 'taunt': detail='迫使敌方非穿透单体攻击自身'; break;
    case 'burn': detail='每轮末每层造成目标气血上限 5.5% 的基础真伤，受施加时攻击力限制，可由灵宝增幅。可触发熔甲或崩岩。'; break;
    case 'shock': detail='可触发雷震子的传导与土系「震岳崩岩」。水雷感电需要潮湿。'; break;
    case 'wet': detail='可触发雷系「水雷感电」与木系「灵木滋养」'; break;
    case 'sword_mark': detail=`通天的绝技或专属技可引爆剑印，每层造成其攻击力 ${SWORD_DAMAGE_PERCENT}% 的真实伤害，引爆至少 2 层削 ${SWORD_DRAIN} 怒`; break;
    case 'weak_spot': detail=`受到的直接伤害 +${percent(value)}%`; break;
    case 'atk_up': detail=`攻击力 +${percent(value)}%`; break;
    case 'atk_down': detail=`攻击力 -${percent(value)}%`; break;
    case 'def_up': detail=`受到伤害降低 ${percent(value)}%`; break;
    case 'def_down': detail=`防御力 -${percent(value)}%`; break;
    case 'spd_up': detail=`速度 +${percent(value)}%`; break;
    case 'spd_down': detail=`速度 -${percent(value)}%`; break;
    case 'crit_up': detail=`暴击率 +${percent(value)}%`; break;
    case 'undying': detail='抵挡 1 次致命伤并恢复 24% 气血'; break;
    case 'thorns': detail=`受直接伤害时反弹 ${percent(value)}% 真伤`; break;
    case 'regen': detail=`每轮末恢复 ${percent(value)}% 气血上限`; break;
    case 'shield': detail='优先吸收伤害（最多为气血上限的 100%）'; break;
  }
  const emphasis=detail.replace(/[+-]?\d+(?:\.\d+)?%/g,'<b>$&</b>');
  const pact=kind==='heartlink'?`<details class="pact-rules">
    <summary>满契急救与证道效果<span class="pact-open">展开</span><span class="pact-close">收起</span></summary>
    <section><b>满契急救</b>
      <p>受击后存活且气血 ≤ ${percent(LINK.threshold)}% 时，消耗 2 层契，净化 1 个减益，恢复 ${percent(LINK.rescue)}% 气血。</p>
    </section>
    <section><b>女娲证道后</b>
      <p>急救时回 ${LINK.rescueRage} 怒。轮初满契且气血 ≥ ${percent(LINK.healthy)}% 时回 ${LINK.rage} 怒。两种情况都获得 1 层蓄势。</p>
      <p>满契且蓄势时，攻击型绝技或专属技消耗 2 层契，本招直伤穿盾，契约加成改为 +${percent(LINK.release)}%。</p>
    </section>
  </details>`:'';
  const source=sourceBreakdown(s,state);
  return `<div class="effect-line${mark||detail.length>14?' long':''}${kind==='heartlink'?' lasting':''}">
    <strong class="effect-name">${icon(statusIcons[kind])}${label}</strong>
    <span class="effect-term">${term}</span>
    <span class="effect-rule">${emphasis}${source.single?`<small class="effect-origin">来自${source.single}</small>`:''}</span>${pact}${source.more??''}
  </div>`;
}
const kinds = {deity:'专属',treasure:'灵宝',art:'神通',array:'阵法',guardian:'护法'};
const acts = {exclusive:'专属',ultimate:'绝技',basic:'普攻'};
function targetTag(i:EnemyIntent) {
  if (!i.targetSlots.length) return '辅助';
  return i.lockType==='scatter'?'随机':intentTargetLabel(i);
}
const unitName=(s:BattleState,id:string) => DEITIES[s.units.find(u=>u.uid===id)?.deityId||'']?.name||'';
const liveIntent=(i:EnemyIntent) => `<div class="battle-alert ${i.isDanger?'danger':''}"><b>${i.skillName} · ${targetTag(i)}</b>
  <p>${i.desc}</p><p>${i.targetSlots.length?lockLabels[i.lockType]+' · ':''}${i.fallbackRule}</p>${i.bossCounterNote?`<p>${i.bossCounterNote}</p><p>首领每轮最多被削减 ${BOSS_DRAIN_LIMIT} 点怒气。</p>`:''}</div>`;
const cache=new WeakMap<HTMLElement,string>();
function markup(el:HTMLElement|null,html:string) {
  if(!el || cache.get(el)===html) return;
  cache.set(el,html);
  el.innerHTML=html;
}
function stageStyle(l:BattleLayout) {
  return [l.split?'split':'',l.stack?'portrait':'',l.short?'shallow':'',l.lane<135?'narrow':'',l.lane<110?'slim-plates':'',l.unitH<76?'mini':''].join(' ');
}
export function resizeArena(el:HTMLElement,l:BattleLayout) {
  const modes=stageStyle(l).split(' ');
  for(const c of ['split','portrait','shallow','narrow','slim-plates','mini']) el.classList.toggle(c,modes.includes(c));
  el.style.cssText=layoutVars(l);
  stageMetrics.set(el, {
    lane: l.lane,
    pitch: l.pitch,
    laneVal: `${l.lane.toFixed(1)}px`,
    pitchVal: `${l.pitch.toFixed(1)}px`,
    split: l.split,
    mini: l.unitH < 76,
  });
}

export function battleScreen(stage:StageDef,st:BattleState,l:BattleLayout) {
  const bosses=st.units.filter(u=>u.isBoss);
  const boss=bosses[0];
  return `<main class="skirmish battle-hud ${stageStyle(l)}" style="${layoutVars(l)}">
    <header class="war-court${bosses.length?' has-boss':''}">
      <div class="battle-heading">
        <button id="btn-retreat" aria-label="撤退" title="撤退">${icon('back')}</button>
        <div class="battle-stage-title" title="${stage.name}">${seal(stage.chapter===6?'无尽':stage.id)}<span>${stage.chapter===6?`第 ${stage.stageNum} 重天`:stage.name.split(' · ')[0]}</span></div>
        <b id="battle-round-pill"></b>
      </div>
      ${bosses.length>1?`<div class="boss-top-banner paired" id="boss-banner">${bosses.map((v,i)=>
        `<button data-battle-unit="${v.uid}" id="boss-slot-${i}">
          <span><b>${DEITIES[v.deityId].name}</b><em></em><strong></strong></span>
          <i class="boss-hp-track"><i class="echo"></i><i class="life"></i><i class="phase-mark"></i></i>
        </button>`).join('')}</div>`:boss?`<button id="boss-banner" class="boss-top-banner" data-battle-unit="${boss.uid}">
        <span>${cloud}<b>${DEITIES[boss.deityId].name}</b> <em id="boss-phase-txt"></em> <strong id="boss-hp-txt"></strong>${cloud}</span>
        <i class="boss-hp-track"><i id="boss-hp-echo"></i><i id="boss-hp-fill"></i>${boss.bossMaxPhases>1?'<i class="phase-mark"></i>':''}</i>
      </button>`:''}
      <div class="battle-controls">
        <button id="btn-war-room" data-open-modal="orders" aria-label="暂停并查看战况" title="暂停并查看战况">${icon('pause')}<span>战况</span></button>
        <button id="btn-toggle-auto" aria-label="智能出牌"></button>
        <div class="rates" role="group" aria-label="战斗速度">${['1×','2×','极速'].map((v,i)=>`<button data-set-speed="${i+1}">${v}</button>`).join('')}</div>
        <button id="cycle-speed" aria-label="切换战斗速度"></button>
        <button data-open-modal="settings" aria-label="设置">${jewel('settings')}</button>
      </div>
    </header>
    <button class="war-wing own" id="battle-flank-left" data-open-modal="orders" title="查看共鸣与阵法"></button>
    <button class="war-wing theirs" id="battle-flank-right" data-open-modal="orders" title="查看敌方行动"></button>
    <button class="compact-wing" id="battle-compact-wing" data-open-modal="orders" title="查看阵法与敌情"></button>
    <div id="battle-units-layer"></div>
    <div id="battle-intent-layer" aria-hidden="true"></div>
    <div id="action-scroll" aria-hidden="true" hidden></div>
    <div id="cinematic-banner-host"></div>
    <div id="card-preview-callout-host"></div>
    <div class="battle-hand-dock">
      <div class="hand-orb-col">
        <div class="spirit-orb"><i aria-hidden="true" class="lotus-jewel"></i>${astrolabe}<strong id="spirit-orb-num"></strong><small>灵力</small></div>
        <button class="pile-pill" id="btn-open-draw-pile">${icon('scroll')}牌库 <b id="draw-pile-cnt"></b></button>
      </div>
      <div class="hand-fan-stage" id="hand-fan-stage"></div>
      <div class="hand-action-col">
        <button class="imperial" id="btn-execute-arena">开始演武</button>
        <button class="pile-pill" id="btn-open-exhaust-pile" title="查看出牌与牌堆">
          <span class="hand-budget"><b id="hand-play-count"></b><small id="hand-exchange"></small></span>
          <span class="hand-used">耗 <b id="exhaust-pile-cnt"></b> · 弃 <b id="discard-pile-cnt"></b></span>
        </button>
      </div>
    </div>
  </main>`;
}

function arrayText(s:BattleState,a:ActiveArrayState,gl:GlEngine) {
  return `<span class="wing-rank" title="${a.name} · ${unitName(s,a.anchorUid)} · 余 ${a.turnsLeft} 轮">${portrait(gl,'scroll',a.scrollId)}<span>${a.name}<small>${unitName(s,a.anchorUid)} · 余 ${a.turnsLeft} 轮</small></span><b>${a.turnsLeft}</b></span>`;
}
let flankLeftEl: HTMLElement | null = null;
let flankRightEl: HTMLElement | null = null;
let compactWingEl: HTMLElement | null = null;
let bossBannerEl: HTMLElement | null = null;
let bossHpTxtEl: HTMLElement | null = null;
let bossPhaseTxtEl: HTMLElement | null = null;
let bossEchoEl: HTMLElement | null = null;
const liveEl = (cached: HTMLElement | null, id: string) =>
  cached?.isConnected ? cached : document.getElementById(id);

export function syncWings(s:BattleState,eff:LiveEffects,gl:GlEngine,units:VisibleUnit[]) {
  const {playerArray:p,enemyArray:e,playerGuardian:g}=eff;
  const alerts=units.flatMap(v=>v.alive&&v.intent?.isDanger?[v.intent]:[]);
  const res=s.resonance.title.split(/[·(（]/)[0].trim();
  flankLeftEl = liveEl(flankLeftEl, 'battle-flank-left');
  flankRightEl = liveEl(flankRightEl, 'battle-flank-right');
  compactWingEl = liveEl(compactWingEl, 'battle-compact-wing');
  markup(flankLeftEl,`<span class="wing-rank"><i class="wing-seal" aria-hidden="true"></i>
    <span>${res}<small>${s.equippedTreasureIds.length} 件灵宝 · 共鸣</small></span></span>
    ${p?arrayText(s,p,gl):''}
    ${g?`<span class="wing-rank" title="${g.name} · 护法待命">${portrait(gl,'scroll',g.scrollId)}<span>${g.name}<small>护法待命</small></span></span>`:''}`);
  const rightHtml=`${e?arrayText(s,e,gl):''}${alerts.slice(0,1).map(i=>`<span class="wing-rank warning"><i class="wing-seal" aria-hidden="true"></i>
      <span>${alerts.length>1?`${alerts.length} 道敌方绝技`:i.skillName}<small>${alerts.length>1?'查看敌情':unitName(s,i.uid)+' · '+targetTag(i)}</small></span></span>`).join('')}`;
  markup(flankRightEl,rightHtml);
  flankRightEl?.classList.toggle('has-warning', alerts.length > 0);
  const compactItems:string[]=[];
  if(p) compactItems.push(`<span class="cw-own">己阵·${p.name.slice(0,4)} 余${p.turnsLeft}</span>`);
  if(g) compactItems.push(`<span class="cw-guard">护法·${g.name.slice(0,4)}</span>`);
  if(e) compactItems.push(`<span class="cw-foe">敌阵·${e.name.slice(0,4)} 余${e.turnsLeft}</span>`);
  if(alerts.length) compactItems.push(`<span class="cw-danger">危 ${alerts.length}</span>`);
  markup(compactWingEl,compactItems.join(''));
}

// Cache local bounds only on layout changes. During a lunge the camera and
// shake are shared by both cards, so frame updates can stay in board space.
type LabelRect={left:number;right:number;top:number;bottom:number;flag:number};
const labelBounds=new WeakMap<HTMLElement,LabelRect[]>();
function trackLabels(el:HTMLElement) {
  if(typeof ResizeObserver==='undefined')return;
  // The seal strip has stable dimensions even while empty. Reserving its
  // bounds before the first status arrives prevents one frame of overlap
  // and avoids re-measuring the card for every change to a counter.
  const labels=Array.from(el.querySelectorAll('.bu-plate,.bu-legend b,.bu-band'));
  const observer=new ResizeObserver(()=>{
    const box=el.getBoundingClientRect();
    if(!box.width||!box.height)return;
    const rects:LabelRect[]=[];
    for(const label of labels) {
      const r=label.getBoundingClientRect();
      if(!r.width||!r.height)continue;
      rects.push({left:(r.left-box.left)/box.width-.5,right:(r.right-box.left)/box.width-.5,
        top:(r.top-box.top)/box.height-.5,bottom:(r.bottom-box.top)/box.height-.5,
        // A narrow layout puts the name outside the HP plate. A sword
        // grazing just the vertical name must leave the HP reading intact.
        flag:label.tagName==='B'?128:label.classList.contains('bu-plate')?32:64});
    }
    labelBounds.set(el,rects);
  });
  observer.observe(el);
  for(const label of labels)observer.observe(label);
}
export function crossedLabels(el:HTMLElement,dx:number,dy:number,w:number,h:number,reachX:number,reachY:number,previous:number,readout=false) {
  let flags=0;
  for(const r of labelBounds.get(el)??[]) {
    // Ignore a grazing rim on entry. Keep a covered label hidden until the
    // card has fully passed it, otherwise tiny recoil can flash the HP bar.
    const inset=previous&r.flag || readout && r.flag!==32 ? 0 : Math.min(5,w*.045);
    if(dx+reachX>r.left*w+inset&&dx-reachX<r.right*w-inset&&
       dy+reachY>r.top*h+inset&&dy-reachY<r.bottom*h-inset)flags|=r.flag;
  }
  return flags;
}

// Keep the health and shield tracks mounted across hits, so their delayed
// traces exhibit the exact size of each impact without reflowing the plate.
export function mountUnitPlate(el:HTMLElement,u:BattleUnit) {
  el.className=`battle-unit-ov ${u.team}${u.isBoss?' commander-plate':''}`;
  el.dataset.uid=u.uid;
  el.innerHTML=`${u.deityId==='hongjun' ? '<span class="dao-wheel" aria-hidden="true">'+DAO_REALMS.map((_,i)=>'<i style="--orbit:'+i+'"></i>').join('')+'</span>' : ''}<i class="bu-preview-ring" data-ring-uid="${u.uid}"></i>
    <span class="bu-band"><span class="bu-signs"></span><span class="bu-creation"></span><span class="bu-statuses"></span></span>
    <span class="bu-plate"><span class="bu-legend"><b>${DEITIES[u.deityId].name}</b><span class="bu-hp-num"></span></span>
      <i class="bu-hp-track"><i class="bu-echo"></i><i class="bu-hp-fill"></i><i class="bu-shield-fill"></i></i>
      <i class="bu-rage-track"><i class="bu-rage-fill"></i></i></span>`;
  plateRefs.set(el, {
    stage: null,
    signs: el.querySelector<HTMLElement>('.bu-signs'),
    creation: el.querySelector<HTMLElement>('.bu-creation'),
    statuses: el.querySelector<HTMLElement>('.bu-statuses'),
    hpNum: el.querySelector<HTMLElement>('.bu-hp-num'),
    hpFill: el.querySelector<HTMLElement>('.bu-hp-fill'),
    shieldFill: el.querySelector<HTMLElement>('.bu-shield-fill'),
    rageFill: el.querySelector<HTMLElement>('.bu-rage-fill'),
    echo: el.querySelector<HTMLElement>('.bu-echo'),
    ring: el.querySelector<HTMLElement>('.bu-preview-ring'),
    daoRings: u.deityId==='hongjun' ? Array.from(el.querySelectorAll<HTMLElement>('.dao-wheel i')) : null,
  });
  trackLabels(el);
}
function enduring(d:VisibleUnit) {
  return (d.daoStacks?' · 天道 '+d.daoStacks+' 层':'')+(d.demonCount?' · 魔威 '+d.demonCount+' 层':'')+(d.demonReborn?' · 已重生':'');
}
/** Only touch the moving strips. Avoid relaying a per-frame property through
 * the entire card tree. The paired bosses each own their own strip. */
export function syncLifeTrail(el:HTMLElement, u:BattleUnit, trail?:LifeTrail) {
  const qv = trail ? (trail.value <= 0 ? 0 : trail.value >= 1 ? 1 : Math.round(trail.value * 500) / 500) : 0;
  const scale=trail ? 'scaleX('+qv+')' : '';
  const paint=(bar:HTMLElement|null)=>{
    if (!bar || bar.style.transform===scale) return;
    bar.style.transform=scale;
    bar.classList.toggle('deep-cut',(trail?.loss??0)>=.35);
  };
  const refs = plateRefs.get(el);
  paint(refs ? refs.echo : el.querySelector('.bu-echo'));
  if (u.isBoss) {
    bossBannerEl = liveEl(bossBannerEl, 'boss-banner');
    if (bossBannerEl) {
      if (bossBannerEl.classList.contains('paired')) {
        paint(bossBannerEl.querySelector('[data-battle-unit="'+u.uid+'"] .echo'));
      } else {
        bossEchoEl = liveEl(bossEchoEl, 'boss-hp-echo');
        paint(bossEchoEl);
      }
    }
  }
}

const plateMemo=new WeakMap<HTMLElement,string>();
const bossHpMemo=new WeakMap<HTMLElement,string>();

export function syncUnitPlate(el:HTMLElement,u:BattleUnit,d:VisibleUnit,eff:LiveEffects,draining=false) {
  const max=Math.max(1,d.maxHp);
  const anchor=eff.playerArray?.anchorUid===u.uid||eff.enemyArray?.anchorUid===u.uid;
  const life=d.creationStacks??0;
  const refs=plateRefs.get(el);
  const m=readStageMetrics(el, refs);
  const stageBits=(m.split?1:0)|(m.mini?2:0);
  const statusSig=d.statuses.length ? d.statuses.map(s=>`${s.kind}:${s.stacks}:${s.turns}`).join(',') : '';
  const intentSig=d.intent ? `${d.intent.skillName}:${d.intent.isDanger?1:0}:${d.intent.lockType}:${d.intent.targetSlots.join('.')}` : '';
  const sig=`${d.hp}/${max}|${d.shield}|${d.rage}|${d.alive?1:0}|${draining?1:0}|${anchor?1:0}|${life}|${d.daoStacks??0}|${d.demonCount??0}|${d.demonReborn?1:0}|${d.plannedAction}|${intentSig}|${statusSig}|${m.laneVal}|${m.pitchVal}|${stageBits}`;
  if(plateMemo.get(el)===sig) return;
  plateMemo.set(el,sig);
  if (u.deityId==='hongjun') {
    const tier=d.alive ? d.daoStacks ?? 0 : 0;
    const rings=refs?.daoRings ?? el.querySelectorAll<HTMLElement>('.dao-wheel i');
    rings.forEach((ring,i)=>{
      const lit=i<tier;
      if (!lit && ring.classList.contains('lit') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        ring.animate([{opacity:.95,transform:'scale(1)'},{opacity:0,transform:'scale(1.24) rotate(28deg)',borderStyle:'dashed'}],{duration:360});
      }
      ring.classList.toggle('lit',lit);
    });
  }
  const groups=statusGroups(d.statuses);
  syncStatusBand(el,u,d,groups,anchor,m,refs);
  const hpEl=refs ? refs.hpNum : el.querySelector<HTMLElement>('.bu-hp-num');
  const guard=d.alive && d.hp>0 ? d.shield : 0;
  const hpLen=String(d.hp).length+(guard?1+String(guard).length:0);
  // Retain the glyph and shield nodes while only their values change.
  // Rebuild on guard entry/exit, when the icon actually changes.
  if(hpEl?.firstElementChild && (hpEl.childElementCount===2)===!!guard){
    const hp=hpEl.firstElementChild;
    if(hp.textContent!==String(d.hp))hp.textContent=String(d.hp);
    const shield=guard ? hpEl.lastElementChild?.lastChild : null;
    if(shield && shield.textContent!=='+'+guard)shield.textContent='+'+guard;
    cache.delete(hpEl);
  }else markup(hpEl,`<span>${d.hp}</span>${guard?`<em>${icon('shield')}+${guard}</em>`:''}`);
  hpEl?.classList.toggle('dense',hpLen>=10);
  hpEl?.classList.toggle('ultra-dense',hpLen>=12);
  el.classList.toggle('has-shield',!!guard);
  el.classList.toggle('draining',draining && !d.alive);
  el.classList.toggle('full-rage',d.rage>=100);
  el.classList.toggle('endangered',d.alive && d.hp>0 && d.hp<=max*.23);
  el.classList.toggle('is-gone',!d.alive);
  const summary=groups.map(g=>` · ${g.name} ${g.list.length} 项 · ${g.list.map(statusLabel).join('、')}`).join('');
  el.setAttribute('aria-label',`${u.team==='player'?'我方':'敌方'} · ${DEITIES[u.deityId].name} · 气血 ${d.hp} · 护盾 ${guard} · 怒气 ${d.rage}${d.intent?' · '+d.intent.skillName+' · '+intentSummary(d.intent):''}${life?' · 造化 '+life+'层':''}${enduring(d)}${summary}`);
  // Each fraction has one consumer. Avoid inheriting a new custom
  // property through the name, status icons and intent on every hit.
  (refs ? refs.hpFill : el.querySelector<HTMLElement>('.bu-hp-fill'))?.style.setProperty('--hp',String(clampHp(d.hp,max)));
  (refs ? refs.shieldFill : el.querySelector<HTMLElement>('.bu-shield-fill'))?.style.setProperty('--guard',String(clampHp(guard,max)));
  (refs ? refs.rageFill : el.querySelector<HTMLElement>('.bu-rage-fill'))?.style.setProperty('--rage',String(clampHp(d.rage,100)));
}
const percent=(v:number)=>Math.round(100*v);
const clampHp=(hp:number,max:number)=>Math.max(0,Math.min(1,hp/Math.max(1,max)));
export function updateBoss(st:BattleState,visible:VisibleUnit[],trails?:ReadonlyMap<string,LifeTrail>) {
  const el=bossBannerEl=liveEl(bossBannerEl,'boss-banner');
  if(!el) return;
  if(el.classList.contains('paired')) {
    let bank=0;
    for (let i=0;i<st.units.length;i++) {
      if(!st.units[i].isBoss)continue;
      const u=visible[i],row=el.children[bank++] as HTMLElement;
      const hpStr=String(clampHp(u.hp,u.maxHp));
      if(bossHpMemo.get(row)!==hpStr){ row.style.setProperty('--hp',hpStr); bossHpMemo.set(row,hpStr); }
      const pct=clampHp(u.hp,u.maxHp);
      row.classList.toggle('gone',!u.alive && !trails?.has(st.units[i].uid));
      markup(row.querySelector('em'),u.alive?(u.bossPhase===1?'Ⅰ':'Ⅱ'):'');
      markup(row.querySelector('strong'),u.alive?(pct>=1?100:Math.min(99,Math.max(1,Math.round(pct*100))))+'%':'已破');
      row.title=`${DEITIES[st.units[i].deityId].name} · ${fmt(u.hp)} / ${fmt(u.maxHp)}`;
    }
    return;
  }
  const boss=st.units.findIndex((u,i)=>u.isBoss&&(visible[i].alive||trails?.has(u.uid)));
  const b=visible[boss],maxPhase=st.units[boss]?.bossMaxPhases??1;
  el.hidden=!b;
  if (!b) return;
  const hpStr=String(clampHp(b.hp,b.maxHp));
  if(bossHpMemo.get(el)!==hpStr){ el.style.setProperty('--hp',hpStr); bossHpMemo.set(el,hpStr); }
  bossHpTxtEl=liveEl(bossHpTxtEl,'boss-hp-txt');
  bossPhaseTxtEl=liveEl(bossPhaseTxtEl,'boss-phase-txt');
  markup(bossHpTxtEl,`${fmt(b.hp)} / ${fmt(b.maxHp)}`);
  markup(bossPhaseTxtEl,maxPhase>1?`${b.bossPhase} 阶`:'');
}

export function currentCardDetail(c:CombatCardInstance,p:CardPlayPreview,armed:boolean,canTuck:boolean,used=false) {
  const source=c.category==='treasure'?TREASURES[c.sourceId]?.name:
    c.category==='deity'?DEITIES[c.sourceId]?.name:undefined;
  const prefix=source&&!c.name.includes(source)&&!c.desc.includes(source)?source+' · ':'';
  const trigger=c.category==='guardian'?SECRET_SCROLLS[c.sourceId]?.guardianSpec?.triggerDesc:undefined;
  const summary=trigger && c.desc.includes(trigger) && p.summaryText.endsWith(trigger)?'':p.summaryText;
  const grouped=summary.replace(/【[^】]+】|（[^）]+）/gu,'<span>$&</span>');
  return `<section class="card-preview-callout ${p.playable?'':'locked'} ${armed?'armed':''}">
    <header>${seal(kinds[c.category])}<b>${c.name}</b><span>${c.cost} 灵力 · ${c.reusable?'循环':'消耗'}</span></header>
    <div class="preview-copy" tabindex="0">
      ${p.playable?'':'<strong>'+(p.reason||'暂时无法出牌')+'</strong>'}
      <p>${prefix?'<b>'+prefix+'</b>':''}${formatSkillText(c.desc)}</p>
      ${p.playable&&grouped?'<strong>'+grouped+'</strong>':''}
    </div>
    ${armed?`<div class="prepare-card"><button class="quiet" data-card-order="cancel">取消</button>
      ${canTuck?'<button class="plain" data-card-order="tuck" title="每轮可免费换一张">免费换牌</button>':`<button class="plain" disabled>${used?'已换牌':'无牌可换'}</button>`}
      <button class="imperial" data-card-order="play" ${p.playable?'':'disabled'}>打出</button></div>`:''}
  </section>`;
}

function formation(s:BattleState,a:ActiveArrayState) {
  return `<section><h3>${a.team==='player'?'我方':'敌方'} · ${a.name}　余 ${a.turnsLeft} 轮</h3>
    <p>${a.teamBonusDesc}</p><p>阵眼 · ${unitName(s,a.anchorUid)}　${a.anchorBonusDesc}</p>
    <p class="caution">${a.backlashDesc}</p></section>`;
}
export function roundPressure(round:number) {
  if (round===THUNDER_START_ROUND-1) return '下轮雷劫';
  return round>=THUNDER_START_ROUND ? `雷劫 ${Math.round(thunderRatio(round)*100)}%` : '';
}
export function battleOrders(s:BattleState,eff:LiveEffects,units:VisibleUnit[],stage:StageDef,gl:GlEngine) {
  const g=eff.playerGuardian;
  const endlessDecay=s.stageId.startsWith('endless-') && s.round>5
    ? Math.round((1-Math.max(.34,1-(s.round-5)*.11))*100) : 0;
  const zhaoPlayer=s.units.some(u=>u.team==='player'&&u.deityId==='zhao_gongming'&&u.alive);
  const zhaoEnemy=s.units.some(u=>u.team==='enemy'&&u.deityId==='zhao_gongming'&&u.alive);
  return `<div class="orders-intro"><b>${stage.chapter===6?'':stage.id+' · '}${stage.name}</b><p>${stage.tacticalTip}</p>
    <p class="caution">第 ${THUNDER_START_ROUND} 轮起，轮末雷劫清除双方护盾，按气血上限扣血，无法免死或复活雷劫亡者。第 39 轮禁疗、禁盾，雷劫达 100%。</p>
    <p class="caution">同归于尽时，落雷前全队平均剩余气血比例更高者胜，阵亡计零。相同则双方各半机会。</p>
    <p class="caution">${s.round>=THUNDER_START_ROUND?`本轮雷劫 ${Math.round(100*thunderRatio(s.round))}%，恢复与新盾 −${Math.round(100*(1-recoveryFactor(s.round)))}%，敌攻 +${Math.round(enemyAttackBonus(s.round)*100)}%。`:'同时敌攻 +10%，加成逐轮翻倍，最高 +5120%。'}</p>
    ${endlessDecay?`<p class="caution">无尽压制（第 ${s.round} 轮）：敌方随从治疗与护盾已衰减 ${endlessDecay}%</p>`:''}
    ${zhaoPlayer?`<p>我方赵公明财气：${s.zhaoWealthStacks}/6 层（全队增攻 +${Math.min(18,Math.floor(s.zhaoWealthStacks/2)*6)}%，满 2 层可供专属技赐予不屈）</p>`:''}
    ${zhaoEnemy?`<p class="caution">敌方赵公明财气：${s.enemyWealthStacks??0}/6 层（敌阵增攻 +${Math.min(18,Math.floor((s.enemyWealthStacks??0)/2)*6)}%）</p>`:''}</div>
    <div class="reading-orders">
      ${(['enemy','player'] as const).map(team=>`<div><h3>${team==='enemy'?'敌方意图':'我方行动'}</h3>${s.units.map((u,j)=>{
        const d=units[j];
        if(u.team!==team) return '';
        const v=DEITIES[u.deityId];
        const skill=d.intent?.skillName||(d.plannedAction==='exclusive'?v.exclusive.skill:v[d.plannedAction]).name;
        const signs=d.alive?statusGroups(d.statuses):[];
        return `<button class="order-row ${d.intent?.isDanger?'danger':''}" data-view-unit="${u.uid}">
          ${portrait(gl,'deity',u.deityId,'card',u.awakened)}<span><b>${v.name} · ${d.alive?skill:'已离场'}</b>
          <small>${d.alive&&d.intent?targetTag(d.intent)+' · ':''}气血 ${fmt(d.hp)} · 怒气 ${d.rage}${d.creationStacks?` · 造化 ${d.creationStacks} 层`:''}${enduring(d)}</small>
          ${signs.length?`<small class="order-signs">${signs.map(g=>`<em class="${g.tone}">${g.name} ${g.list.length} · ${statusLabel(g.list[0])}${g.list.length>1?'等':''}</em>`).join('')}</small>`:''}</span>›</button>`;
      }).join('')}</div>`).join('')}
    </div>
    <div class="reading-orders">
      <div>
        ${eff.enemyArray?formation(s,eff.enemyArray):''}
        ${eff.playerArray?formation(s,eff.playerArray):''}
        ${g?`<section><h3>护法 · ${g.name}</h3><p>${g.triggerDesc} ${g.effectDesc}</p><p>${g.bossFallbackDesc}</p></section>`:''}
        <section><h3>${s.resonance.title}</h3><p>${s.resonance.summary}</p></section>
        ${s.playerSynergies.filter(g=>g.tier).map(g=>`<p>${g.name} · ${g.bonusText}</p>`).join('')}
      </div>
      <div><h3>携行灵宝</h3>${s.equippedTreasureIds.map(id=>{
        const t=TREASURES[id],a=s.equippedTreasureLevels[id];
        return `<section><b>${t.name} · ${t.passiveName}</b><p>${t.passiveDesc}</p>
          <small>${formatTreasurePassiveValue(t,a.level,a.refine)}</small></section>`;
      }).join('')||'未携带灵宝'}</div>
    </div>
    <p class="hint">没打出的牌会保留，轮初补至 ${HAND_LIMIT} 张。每轮最多打 ${PLAYS_PER_ROUND} 张，还能免费换 1 张。专属技会替代本轮行动，保留怒气。点选或上拖即可出牌。</p>`;
}

export function battleDossier(u:BattleUnit,d:VisibleUnit,gl:GlEngine,st?:BattleState,alive=(other:BattleUnit)=>other.alive) {
  const v=DEITIES[u.deityId];
  const shield=d.statuses.find(t=>t.kind==='shield');
  const groups=statusGroups(d.statuses);
  const chips=groups.map((g,index)=>`<section class="status-set ${g.tone}">
    <h4>${g.name} ${g.list.length} 项${index===0?'<small>按种类计，护盾与造化另列</small>':''}</h4>
    ${g.list.map(s=>statusDetail(s,st)).join('')}</section>`).join('');
  const wealth=st && (u.deityId==='zhao_gongming' || st.units.some(x=>x.team===u.team&&x.deityId==='zhao_gongming'&&x.alive))
    ? (u.team==='player' ? st.zhaoWealthStacks : st.enemyWealthStacks??0) : null;
  const wealthTag=wealth!==null?`<div class="effect-line long"><strong class="effect-name">${icon('star')}财气 ${wealth}/6 层</strong>
    <span class="effect-rule">全队增攻 +${Math.min(18,Math.floor(wealth/2)*6)}%（满 2 层可供专属技赐予不屈）</span></div>`:'';
  const malice=st?.units.some(other=>other.team===u.team && other.deityId==='luohou' && alive(other));
  const lasting=[
    d.daoStacks&&(u.deityId==='hongjun'
      ? [DAO_REALMS[d.daoStacks-1].name+' '+d.daoStacks+'/5',DAO_REALMS[d.daoStacks-1].detail+' · 扣血跌一重，轮初升一重']
      : ['天道 '+d.daoStacks+'/5','攻击 +'+d.daoStacks*10+'% · 气血上限 +'+fmt(d.daoVitality??0)]),
    u.deityId==='luohou'&&st&&['以杀证道','本轮增伤 +'+demonFury(st.round)+'%'],
    d.demonCount&&['魔威 '+d.demonCount+'/'+DEMON.cap,'伤害 +'+DEMON.soul*d.demonCount+'%'],
    d.demonReborn&&['无相重生','已满血复生 · 伤害 +50%'],
    d.swordWill&&['剑势 '+d.swordWill+'/4','攻击 +'+d.swordWill*18+'%'],
    d.bastion&&['开天劲 '+d.bastion+'/4','攻击 +'+d.bastion*18+'% · 减伤 '+d.bastion*5+'% · 穿防 '+d.bastion*15+'%'],
    d.vitalityBonus&&['老君延寿','气血上限 +'+fmt(d.vitalityBonus)],
  ].map(pair=>pair?`<div class="effect-line long"><strong class="effect-name">${icon('star')}${pair[0]}</strong><span class="effect-rule">${pair[1]} · 本场有效</span></div>`:'').join('');
  const creation=d.creationStacks?`<div class="effect-line long"><strong class="effect-name">${icon('heart')}造化 ${d.creationStacks}/${CREATION_MAX}</strong>
    <span class="effect-rule">直伤减 6%${d.creationStacks>=3?' · 轮末回血 6%':' · 3 层回春'}${d.creationStacks===CREATION_MAX?' · 可抵挡致命伤并回血 30%':' · 满层免死'}</span></div>`:'';
  const bossRule=u.isBoss?`<div class="battle-alert"><b>首领霸体</b><p>① 眩晕/封法转为降攻 20% + 破甲 15%（2 轮） · ② 每轮至多削怒 ${BOSS_DRAIN_LIMIT} 点 · ③ 半血进入第二阶段获得 16% 护盾并永久增攻 15%</p></div>`:'';
  return `<div class="dossier-top">${portrait(gl,'deity',u.deityId,'card',u.awakened)}
    <section><h3>${v.name} <small>${u.level} 级${d.alive?'':' · 已离场'}</small></h3>
      <p>${deityAspect(u.deityId,u.awakened).title} · ${DEITY_PATH_INFO[u.path].name} · ${ELEMENT_INFO[u.element].name}系</p>
      ${groups.length?`<div class="dossier-counts">${groups.map(g=>`<b class="${g.tone}">${g.name} ${g.list.length}</b>`).join('')}</div>`:''}
    </section>
    <div class="dossier-readout">
      <span>气血 <b>${fmt(d.hp)}/${fmt(d.maxHp)}</b></span><span>护盾 <b>${fmt(d.shield)}</b></span><span>怒气 <b>${d.rage}</b></span>
      <span>基础攻击 <b>${u.atk}</b></span><span>防御 <b>${u.def}</b></span><span>速度 <b>${u.spd}</b></span>
    </div></div>
    ${d.intent&&d.alive?liveIntent(d.intent):''}
    ${malice?`<div class="battle-alert"><b>魔祖在场</b><p>全队攻击 +${DEMON.attack}%，罗睺以外的队友受疗、护体和八卦阵减伤效果降低 ${DEMON.penalty}%。罗睺离场时解除。</p></div>`:''}
    ${lasting||creation||wealthTag||shield?`<div class="status-ledger">${lasting}${creation}${wealthTag}${shield?statusDetail(shield,st):''}</div>`:''}
    ${chips?`<div class="status-pair">${chips}</div>`:''}
    ${bossRule}
    <div class="reading-orders dossier-skills">${[v.passive,v.basic,v.ultimate,...(u.team==='player'?[v.exclusive.skill]:[])].map((skill,i)=>
      `<section><h3>${['被动','普攻','绝技','专属技'][i]} · ${skill.name}</h3>
        <p>${formatSkillText('vfx' in skill?getBattleSkillDescription(skill,u):getPassiveDescription(skill,u.team==='player'&&u.awakened))}</p></section>`).join('')}
      ${u.awakened?`<section><h3>证道 · ${AWAKENING_GIFTS[u.deityId].name}</h3><p>${formatSkillText(awakeningGift(u.deityId,u.skillLv).desc)}</p></section>`:''}</div>`;
}
