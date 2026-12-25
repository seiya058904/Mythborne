import { deityAspect } from '../data/apotheosis';
import { AWAKENING_GIFTS, BOSS_DRAIN_LIMIT, CREATION_MAX } from '../data/ascendantSkills';
import { DEITIES, DEITY_PATH_INFO, ELEMENT_INFO, getSkillDescription } from '../data/deities';
import { TREASURES, formatTreasurePassiveValue } from '../data/treasures';
import { DUEL, LINK, RESERVE } from '../engine/battleLinks';
import type { GlEngine } from '../render/glEngine';
import type { ActiveArrayState, ActiveGuardianState, BattleState, BattleUnit, CardPlayPreview, CombatCardInstance, EnemyIntent, StageDef, StatusEffect, StatusKind } from '../types';
import { portrait } from './catalogue';
import { fmt, icon, jewel, seal } from './insignia';
import { astrolabe, cloud } from './ornament';
import { layoutVars, type BattleLayout } from './battleLayout';
import { lockLabels } from './battleIntent';
import './battleHud.css';

export type VisibleUnit = Pick<BattleUnit,'slot'|'alive'|'hp'|'maxHp'|'rage'|'bossPhase'|'creationStacks'|'statuses'|'intent'|'plannedAction'> & {shield:number};
export interface LiveEffects {
  playerArray:ActiveArrayState|null;
  enemyArray:ActiveArrayState|null;
  playerGuardian:ActiveGuardianState|null;
}
const names:Record<StatusKind,string>={
  shield:'护盾',burn:'灼烧',shock:'感电',wet:'潮湿',stun:'眩晕',seal:'封法',taunt:'嘲讽',atk_up:'强攻',atk_down:'弱攻',
  def_up:'护体',def_down:'破甲',spd_up:'加速',spd_down:'迟缓',crit_up:'会心',sword_mark:'剑印',weak_spot:'破绽',
  undying:'不屈',thorns:'荆棘',regen:'再生',heartlink:'补天契',duel:'斗痕',reserve:'蓄势',
};
const debuffs = new Set<StatusKind>(['burn','shock','wet','stun','seal','atk_down','def_down','spd_down','sword_mark','weak_spot','duel']);
// Show disabled actions and life-saving effects before routine modifiers. The
// shield has its own track. Keep equal priorities in application order.
const priority:Partial<Record<StatusKind,number>>={
  stun:10,seal:9,undying:8,heartlink:7,duel:7,reserve:6,taunt:5,sword_mark:4,weak_spot:4,burn:3,wet:3,shock:3,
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
function statusBadge(s:StatusEffect) {
  const mark=marks[s.kind];
  const label=mark?mark.short+s.stacks:names[s.kind]+(s.stacks>1?s.stacks:'');
  const rank=mark?(s.stacks>=mark.max?' charged':' mark'):s.kind==='stun'||s.kind==='seal'?' bound':'';
  return `<i class="${debuffs.has(s.kind)?'bad':'good'}${rank}">${label}</i>`;
}
function statusDetail(s:StatusEffect) {
  const {kind,stacks,turns,value}=s;
  const mark=marks[kind];
  const tone=debuffs.has(kind)?'bad':'good';
  const term=kind==='heartlink'?'女娲在阵时生效':`余 ${turns} 轮`;
  if(mark) {
    const effect=kind==='heartlink'?`直伤 +${percent(stacks*LINK.bonus)}%。每轮加 1 层。满层受伤后若存活且气血不高于 ${percent(LINK.threshold)}%，降至 1 层，净化并回复 ${percent(LINK.rescue)}% 气血。女娲证道后，轮初满层且气血至少 ${percent(LINK.healthy)}% 时回怒 ${LINK.rage}。`
      :kind==='duel'?`孙悟空后续直击此目标时伤害 +${percent(stacks*DUEL.bonus)}%。可净化。`
      :`下次绝技或专属技的直伤、按攻击计算的治疗与护盾 +${percent(stacks*RESERVE.bonus)}%。出招后清空，可驱散。`;
    return `<section class="bond-note ${tone}"><h4>${names[kind]} · ${stacks}/${mark.max} 层 <small>${term}</small></h4><p>${effect}</p></section>`;
  }
  const detail=kind==='stun'?' · 无法出手':kind==='seal'?' · 禁用绝技与专属技'
    :kind==='undying'?' · 可抵挡一次致命伤':kind==='weak_spot'?` · 受到直伤 +${percent(value)}%`
    :kind==='shield'?` ${fmt(value)}`:/^(atk|def|crit|spd)_|^(regen|thorns)$/.test(kind)?` ${percent(value)}%`:'';
  return `<span class="${tone}">${statusLabel(s)}${detail} · ${term}</span>`;
}
const kinds = {deity:'专属',treasure:'灵宝',art:'神通',array:'阵法',guardian:'护法'};
const acts = {exclusive:'专属',ultimate:'绝技',basic:'常规'};
function targetTag(i:EnemyIntent) {
  const cols=['左','中','右'];
  if (i.lockType==='all_allies') return i.targetSlots.length?'全体':'辅助';
  if (i.lockType==='scatter') return '随机';
  if (i.lockType==='lock_row') return i.targetSlots[0]>2?'后排':'前排';
  if (i.lockType==='lock_col') return `${cols[i.targetSlots[0]%3]}列`;
  if (!i.targetSlots.length) return '辅助';
  return `${i.targetSlots[0]>2?'后':'前'}${cols[i.targetSlots[0]%3]}`;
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
  return [l.split?'split':'',l.stack?'portrait':'',l.short?'shallow':'',l.lateral?'lateral':'',l.lane<135?'narrow':'',l.unitH<76?'mini':''].join(' ');
}
export function resizeArena(el:HTMLElement,l:BattleLayout) {
  const modes=stageStyle(l).split(' ');
  for(const c of ['split','portrait','shallow','lateral','narrow','mini']) el.classList.toggle(c,modes.includes(c));
  el.style.cssText=layoutVars(l);
}

export function battleScreen(stage:StageDef,st:BattleState,l:BattleLayout) {
  const bosses=st.units.filter(u=>u.isBoss);
  const boss=bosses[0];
  return `<main class="skirmish battle-hud ${stageStyle(l)}" style="${layoutVars(l)}">
    <header class="war-court">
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
        <button id="btn-war-room" data-open-modal="orders" title="暂停并查看战况">${icon('pause')}<span>战况</span></button>
        <button id="btn-toggle-auto" aria-label="智能出牌"></button>
        <div class="rates" aria-label="战斗速度">${['1×','2×','极速'].map((v,i)=>`<button data-set-speed="${i+1}">${v}</button>`).join('')}</div>
        <button id="cycle-speed" aria-label="切换战斗速度"></button>
        <button data-open-modal="settings" aria-label="设置">${jewel('settings')}</button>
      </div>
    </header>
    <button class="war-wing own" id="battle-flank-left" data-open-modal="orders" title="查看共鸣与阵法"></button>
    <button class="war-wing theirs" id="battle-flank-right" data-open-modal="orders" title="查看敌方行动"></button>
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
        <button class="pile-pill" id="btn-open-exhaust-pile">耗 <b id="exhaust-pile-cnt"></b> · 弃 <b id="discard-pile-cnt"></b></button>
      </div>
    </div>
  </main>`;
}

function arrayText(s:BattleState,a:ActiveArrayState,gl:GlEngine) {
  return `<span class="wing-rank" title="${a.name} · ${unitName(s,a.anchorUid)} · 余 ${a.turnsLeft} 轮">${portrait(gl,'scroll',a.scrollId)}<span>${a.name}<small>${unitName(s,a.anchorUid)} · 余 ${a.turnsLeft} 轮</small></span><b>${a.turnsLeft}</b></span>`;
}
export function syncWings(s:BattleState,eff:LiveEffects,gl:GlEngine,units:VisibleUnit[]) {
  const {playerArray:p,enemyArray:e,playerGuardian:g}=eff;
  const alerts=units.flatMap(v=>v.alive&&v.intent?.isDanger?[v.intent]:[]);
  const res=s.resonance.title.split(/[·(（]/)[0].trim();
  markup(document.getElementById('battle-flank-left'),`<span class="wing-rank"><i class="wing-seal" aria-hidden="true"></i>
    <span>${res}<small>${s.equippedTreasureIds.length} 件灵宝 · 共鸣</small></span></span>
    ${p?arrayText(s,p,gl):''}
    ${g?`<span class="wing-rank" title="${g.name} · 护法待命">${portrait(gl,'scroll',g.scrollId)}<span>${g.name}<small>护法待命</small></span></span>`:''}`);
  markup(document.getElementById('battle-flank-right'),`${e?arrayText(s,e,gl):''}
    ${alerts.slice(0,1).map(i=>`<span class="wing-rank warning"><i class="wing-seal" aria-hidden="true"></i>
      <span>${alerts.length>1?`${alerts.length} 道强技`:i.skillName}<small>${alerts.length>1?'查看敌情':unitName(s,i.uid)+' · '+targetTag(i)}</small></span></span>`).join('')}`);
}

// Keep the health and shield tracks mounted across hits, so their delayed
// traces exhibit the exact size of each impact without reflowing the plate.
export function mountUnitPlate(el:HTMLElement,u:BattleUnit) {
  el.className=`battle-unit-ov ${u.team}${u.isBoss?' commander-plate':''}`;
  el.dataset.uid=u.uid;
  el.innerHTML=`<i class="bu-preview-ring" data-ring-uid="${u.uid}"></i>
    <span class="bu-creation"></span><span class="bu-signs"></span><span class="bu-statuses"></span>
    <span class="bu-plate"><span class="bu-legend"><b>${DEITIES[u.deityId].name}</b><span class="bu-hp-num"></span></span>
      <i class="bu-hp-track"><i class="bu-echo"></i><i class="bu-hp-fill"></i><i class="bu-shield-fill"></i></i>
      <i class="bu-rage-track"><i class="bu-rage-fill"></i></i></span>`;
}
export function syncUnitPlate(el:HTMLElement,u:BattleUnit,d:VisibleUnit,eff:LiveEffects) {
  const max=Math.max(1,d.maxHp);
  const anchor=eff.playerArray?.anchorUid===u.uid||eff.enemyArray?.anchorUid===u.uid;
  const life=d.creationStacks??0;
  markup(el.querySelector('.bu-creation'),life?`<i class="${life===CREATION_MAX?'whole':''}" aria-label="造化${life}层">造${life}</i>`:'');
  const flags=d.statuses.filter(s=>s.kind!=='shield').sort(byPriority);
  const danger=d.intent?.isDanger;
  const glyph=d.intent ? `<span class="bu-intent ${danger?'danger':''}">${danger?'<i>危</i>':''}${targetTag(d.intent)}</span>`
    :d.plannedAction!=='basic'?`<span class="bu-plan ${d.plannedAction}">${acts[d.plannedAction]}</span>`:'';
  const stat=flags.slice(0,2).map(statusBadge).join('');
  markup(el.querySelector('.bu-signs'),`${anchor?'<span class="bu-anchor-pin" aria-label="阵眼">阵<i>眼</i></span>':''}${glyph}`);
  markup(el.querySelector('.bu-statuses'),stat+(flags.length>2?`<i>+${flags.length-2}</i>`:''));
  markup(el.querySelector('.bu-hp-num'),`<span>${d.hp}</span>${d.shield?`<em>+${d.shield}</em>`:''}`);
  el.classList.toggle('has-shield',!!d.shield);
  el.classList.toggle('full-rage',d.rage>=100);
  el.classList.toggle('endangered',d.alive && d.hp<=max*.23);
  el.classList.toggle('is-gone',!d.alive);
  el.setAttribute('aria-label',`${u.team==='player'?'我方':'敌方'} · ${DEITIES[u.deityId].name} · 气血 ${d.hp} · 护盾 ${d.shield} · 怒气 ${d.rage}${d.intent?' · '+d.intent.skillName:''}${life?' · 造化 '+life+'层':''}${flags.length?' · '+flags.map(statusLabel).join('、'):''}`);
  el.style.setProperty('--hp',String(d.hp/max));
  el.style.setProperty('--guard',String(Math.min(1,d.shield/max)));
  el.style.setProperty('--rage',String(d.rage/100));
}
const percent=(v:number)=>Math.round(100*v);
const clampHp=(hp:number,max:number)=>Math.max(0,Math.min(1,hp/Math.max(1,max)));
export function updateBoss(st:BattleState,visible:VisibleUnit[]) {
  const el=document.getElementById('boss-banner');
  if(!el) return;
  if(el.classList.contains('paired')) {
    let bank=0;
    for (let i=0;i<st.units.length;i++) {
      if(!st.units[i].isBoss)continue;
      const u=visible[i],row=el.children[bank++] as HTMLElement;
      const pct=clampHp(u.hp,u.maxHp);
      row.style.setProperty('--hp',String(pct));
      row.classList.toggle('gone',!u.alive);
      markup(row.querySelector('em'),u.alive?(u.bossPhase===1?'Ⅰ':'Ⅱ'):'');
      markup(row.querySelector('strong'),u.alive?(pct>=1?100:Math.min(99,Math.max(1,Math.round(pct*100))))+'%':'已破');
      row.title=`${DEITIES[st.units[i].deityId].name} · ${fmt(u.hp)} / ${fmt(u.maxHp)}`;
    }
    return;
  }
  const boss=st.units.findIndex((u,i)=>u.isBoss&&visible[i].alive);
  const b=visible[boss],maxPhase=st.units[boss]?.bossMaxPhases??1;
  el.hidden=!b;
  if (!b) return;
  el.style.setProperty('--hp',String(b.hp/Math.max(1,b.maxHp)));
  markup(document.getElementById('boss-hp-txt'),`${fmt(b.hp)} / ${fmt(b.maxHp)}`);
  markup(document.getElementById('boss-phase-txt'),maxPhase>1?`${b.bossPhase} 阶`:'');
}

export function currentCardDetail(c:CombatCardInstance,p:CardPlayPreview,armed:boolean,canTuck:boolean,power:number,used=false) {
  const source=c.category==='treasure'?TREASURES[c.sourceId]?.name:
    c.category==='deity'?DEITIES[c.sourceId]?.name:undefined;
  const prefix=source&&!c.name.includes(source)?source+' · ':'';
  return `<section class="card-preview-callout ${p.playable?'':'locked'} ${armed?'armed':''}">
    <header>${seal(kinds[c.category])}<b>${c.name}</b><span>${c.cost} 灵力 · ${c.reusable?'循环':'消耗'}</span></header>
    <div class="preview-copy" tabindex="0"><p><b class="preview-rating">${prefix}战力 ${fmt(power)}</b> ${c.desc}</p>
    <strong>${p.playable?p.summaryText:p.reason || '暂时无法出牌'}</strong></div>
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
export function battleOrders(s:BattleState,eff:LiveEffects,units:VisibleUnit[],stage:StageDef,gl:GlEngine) {
  const g=eff.playerGuardian;
  return `<div class="orders-intro"><b>${stage.chapter===6?'':stage.id+' · '}${stage.name}</b><p>${stage.tacticalTip}</p></div>
    <div class="reading-orders">
      ${(['enemy','player'] as const).map(team=>`<div><h3>${team==='enemy'?'敌方意图':'我方行动'}</h3>${s.units.map((u,j)=>{
        const d=units[j];
        if(u.team!==team) return '';
        const v=DEITIES[u.deityId];
        const skill=d.intent?.skillName||(d.plannedAction==='exclusive'?v.exclusive.skill:v[d.plannedAction]).name;
        const signs=d.alive?d.statuses.filter(t=>marks[t.kind]||t.kind==='stun'||t.kind==='seal'||t.kind==='undying').sort(byPriority):[];
        return `<button class="order-row ${d.intent?.isDanger?'danger':''}" data-view-unit="${u.uid}">
          ${portrait(gl,'deity',u.deityId,'card',u.awakened)}<span><b>${v.name} · ${d.alive?skill:'已离场'}</b>
          <small>${d.alive&&d.intent?targetTag(d.intent)+' · ':''}气血 ${fmt(d.hp)} · 怒气 ${d.rage}${d.creationStacks?` · 造化 ${d.creationStacks} 层`:''}</small>
          ${signs.length?`<small class="order-signs">${signs.map(s=>`<em class="${debuffs.has(s.kind)?'bad':'good'}">${statusLabel(s)}</em>`).join('')}</small>`:''}</span>›</button>`;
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
    <p class="hint">智能出牌会根据局势安排手牌。切换手动后，点选再打出，或直接向上拖动。每轮可免费换一张，未用的手牌留在手中。点击战场上的神将可以查看详情。</p>`;
}

export function battleDossier(u:BattleUnit,d:VisibleUnit,gl:GlEngine) {
  const v=DEITIES[u.deityId];
  const chips=d.statuses.slice().sort(byPriority).map(statusDetail).join('');
  return `<div class="dossier-top">${portrait(gl,'deity',u.deityId,'card',u.awakened)}
    <section><h3>${v.name} · ${u.level} 级${d.alive?'':' · 已离场'}</h3>
      <p>${deityAspect(u.deityId,u.awakened).title} · ${DEITY_PATH_INFO[u.path].name} · ${ELEMENT_INFO[u.element].name}系</p>
      <p class="dossier-readout"><span>气血 ${fmt(d.hp)}/${fmt(d.maxHp)}</span><span>护盾 ${fmt(d.shield)}</span><span>怒气 ${d.rage}</span></p>
      <small class="dossier-readout"><span>基础攻击 ${u.atk}</span><span>防御 ${u.def}</span><span>速度 ${u.spd}</span></small>
    </section></div><div class="war-status">${d.creationStacks?`<span class="good">造化 ${d.creationStacks}/${CREATION_MAX} · 直伤减 8%${d.creationStacks>=3?' · 轮末回血 6%':' · 3 层回春'}${d.creationStacks===CREATION_MAX?' · 可抵挡致命伤并回血 30%':' · 满层免死'}</span>`:''}${chips}</div>
    ${d.intent&&d.alive?liveIntent(d.intent):''}
    <div class="reading-orders">${[v.passive,v.basic,v.ultimate,...(u.team==='player'?[v.exclusive.skill]:[])].map((skill,i)=>
      `<section><h3>${['被动','常规技','绝技','专属技'][i]} · ${skill.name}</h3>
        <p>${'vfx' in skill?getSkillDescription(skill,u.skillLv):skill.desc}</p></section>`).join('')}
      ${u.awakened?`<section><h3>证道 · ${AWAKENING_GIFTS[u.deityId].name}</h3><p>${AWAKENING_GIFTS[u.deityId].desc}</p></section>`:''}</div>`;
}
