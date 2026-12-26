import { deityAspect } from '../data/apotheosis';
import { AWAKENING_GIFTS, BOSS_DRAIN_LIMIT, CREATION_MAX } from '../data/ascendantSkills';
import { DEITIES, DEITY_PATH_INFO, ELEMENT_INFO, getSkillDescription } from '../data/deities';
import { TREASURES, formatTreasurePassiveValue } from '../data/treasures';
import { DUEL, LINK, RESERVE } from '../engine/battleLinks';
import { isDebuff } from '../engine/status';
import type { GlEngine } from '../render/glEngine';
import type { ActiveArrayState, ActiveGuardianState, BattleState, BattleUnit, CardPlayPreview, CombatCardInstance, EnemyIntent, StageDef, StatusEffect, StatusKind } from '../types';
import { portrait } from './catalogue';
import { fmt, icon, jewel, seal, type Icon } from './insignia';
import { astrolabe, cloud } from './ornament';
import { layoutVars, type BattleLayout } from './battleLayout';
import { intentSummary, intentTargetLabel, lockLabels } from './battleIntent';
import { formatSkillText } from './richText';
import './battleHud.css';

export type VisibleUnit = Pick<BattleUnit,'slot'|'alive'|'hp'|'maxHp'|'rage'|'bossPhase'|'creationStacks'|'statuses'|'intent'|'plannedAction'> & {shield:number};
export interface LiveEffects {
  playerArray:ActiveArrayState|null;
  enemyArray:ActiveArrayState|null;
  playerGuardian:ActiveGuardianState|null;
}
const names:Record<StatusKind,string>={
  tailwind:'借风',kindling:'火引',sutra:'净衣',penance:'戒印',
  shield:'护盾',burn:'灼烧',shock:'感电',wet:'潮湿',stun:'眩晕',seal:'封法',taunt:'嘲讽',atk_up:'增攻',atk_down:'降攻',
  def_up:'护体',def_down:'破甲',spd_up:'加速',spd_down:'减速',crit_up:'会心',sword_mark:'剑印',weak_spot:'破绽',
  undying:'不屈',thorns:'荆棘',regen:'再生',heartlink:'补天契',duel:'斗痕',reserve:'蓄势',
};
// Show disabled actions and life-saving effects before routine modifiers. The
// shield has its own track. Keep equal priorities in application order.
const priority:Partial<Record<StatusKind,number>>={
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
// Use the same lane as the life plate. Never measure an animated card. Every
// update reserves both totals and tactical signs before fitting optional names.
function syncStatusBand(el:HTMLElement,u:BattleUnit,d:VisibleUnit,groups:ReturnType<typeof statusGroups>,anchor:boolean) {
  const stage=el.closest<HTMLElement>('.skirmish');
  const lane=parseFloat(stage?.style.getPropertyValue('--lane')||'0');
  const pitch=parseFloat(stage?.style.getPropertyValue('--row-h')||'0');
  const lateral=stage?.classList.contains('lateral');
  const longName=stage?.classList.contains('mini')&&DEITIES[u.deityId].name.length>3;
  const space=stage?.classList.contains('split')?lane:Math.min(lane,pitch);
  const size=lateral?11:Math.max(lane<80?10:11,Math.min(32,Math.floor(space*.084)));
  const compact=lane<135;
  // Arial digits, full-width Chinese characters, padding and a one-pixel gap.
  const inset=lane<80?1:compact?3:Math.ceil(size*.28)+3;
  const cost=(text:string)=>Math.ceil((text.length-(text.match(/\d/g)?.length??0)*.43)*size)+inset;
  const life=d.creationStacks??0;
  const plan=u.team==='enemy'?d.intent?.isDanger?'危':'':d.plannedAction!=='basic'?acts[d.plannedAction]:'';
  let room=Math.floor(lane*.953)-3-(longName?14:0);
  for(const g of groups) room-=cost(g.name[0]+g.list.length);
  const flagCost=(short:boolean)=>(anchor?cost(short?'阵':'阵眼'):0)+(plan?cost(short?plan[0]:plan):0);
  const short=lateral||room<flagCost(false)+(life?cost('造化'+life):0);
  const creation=life?(short?'造':'造化')+life:'';
  const sideLife=!lateral&&!!life&&room<flagCost(true)+cost(creation);
  if(creation&&!sideLife) room-=cost(creation);
  const sideFlags=!lateral&&room<flagCost(true);
  room-=flagCost(short);
  el.style.setProperty('--tag-size',size+'px');
  el.classList.toggle('small-tags',lane<80);
  el.classList.toggle('long-name',!!longName);
  el.classList.toggle('side-life',sideLife);
  el.classList.toggle('side-flags',sideFlags);
  const glyph=!plan?'':u.team==='enemy'?'<span class="bu-intent danger" aria-label="危险预告">危</span>'
    :`<span class="bu-plan ${d.plannedAction}" aria-label="${plan}">${short?plan[0]:plan}</span>`;
  markup(el.querySelector('.bu-signs'),`${anchor?`<span class="bu-anchor-pin" aria-label="阵眼">${short?'阵':'阵眼'}</span>`:''}${glyph}`);
  markup(el.querySelector('.bu-creation'),life?`<i class="${life===CREATION_MAX?'whole':''}" aria-label="造化${life}层">${creation}</i>`:'');
  // Give each polarity a name first, resolving ties in favour of control.
  const selected=new Set<StatusEffect>();
  // Leave daylight between neighbouring ribbons. Never skip a higher
  // priority label merely because a lower priority one has fewer letters.
  room-=Math.floor(lane*.05);
  if(lane>=80&&!lateral&&!sideLife&&!sideFlags) for(let i=0;i<4;i++) {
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
  markup(el.querySelector('.bu-statuses'),groups.map(({tone,name,list})=>
    `<span class="bu-group ${tone}"><strong>${name[0]}${list.length}</strong>${list.filter(s=>selected.has(s)).map(s=>statusBadge(s,icons)).join('')}</span>`).join(''));
}
function statusDetail(s:StatusEffect) {
  const {kind,stacks,turns,value}=s;
  const mark=marks[kind];
  const tone=isDebuff(kind)?'bad':'good';
  const term=kind==='heartlink'?'女娲在阵时生效，不可驱散':`余 ${turns} 轮`;
  if(mark) {
    const effect=kind==='heartlink'?`直伤 +${percent(stacks*LINK.bonus)}%，每轮加1层。满契受击存活且气血≤${percent(LINK.threshold)}% 时，耗2层净化1个减益，恢复${percent(LINK.rescue)}% 气血。女娲证道后，救援回${LINK.rescueRage}怒，轮初满契且气血≥${percent(LINK.healthy)}% 回${LINK.rage}怒，均得1层蓄势。满契且蓄势时，攻击型绝技或专属技耗2层契，直伤穿盾，契约加成改为${percent(LINK.release)}%。`
      :kind==='duel'?`孙悟空后续直击此目标增伤 +${percent(stacks*DUEL.bonus)}%（可净化）。`
      :`下次绝技或专属技的直伤、按攻击计算的治疗与护盾 +${percent(stacks*RESERVE.bonus)}%（出招消耗，可驱散）。`;
    return `<section class="bond-note ${tone}"><h4>${names[kind]} · ${stacks}/${mark.max} 层 <small>${term}</small></h4><p>${effect}</p></section>`;
  }
  let detail='';
  switch (kind) {
    case 'tailwind': detail=' · 下次招式命中仍存活的首名敌人时消耗，点燃该敌及同列另一敌 2 轮。可驱散'; break;
    case 'kindling': detail=' · 施印者的队友以招式命中时，若仍在灼烧，消印并额外结算一次全部灼烧，不缩短持续时间。可净化'; break;
    case 'sutra': detail=' · 抵挡 1 次敌将施加的减益，消耗后给施术者附加戒印。无法抵挡戒印，可驱散'; break;
    case 'penance': detail=` · 下次受招式命中时消印，攻击者驱散 1 个增益并窃取至多 25 点怒气。首领每轮最多被削减 ${BOSS_DRAIN_LIMIT} 点怒气。可净化`; break;
    case 'stun': detail=' · 无法行动'; break;
    case 'seal': detail=' · 无法施放绝技与专属技'; break;
    case 'taunt': detail=' · 迫使敌方非穿透单体攻击自身'; break;
    case 'burn': detail=` · 每轮末受 ${Math.round(5.5*Math.max(1,stacks))}% 气血真伤（可触发熔甲/崩岩）`; break;
    case 'shock': detail=' · 水雷连携引子，易受雷系连锁及土系「震岳崩岩」'; break;
    case 'wet': detail=' · 可触发雷系「水雷感电」与木系「灵木滋养」'; break;
    case 'sword_mark': detail=' · 可被通天绝技/专属引爆，每层造成穿防真伤'; break;
    case 'weak_spot': detail=` · 受到的直接伤害 +${percent(value)}%`; break;
    case 'atk_up': detail=` · 攻击力 +${percent(value)}%`; break;
    case 'atk_down': detail=` · 攻击力 -${percent(value)}%`; break;
    case 'def_up': detail=` · 受到伤害降低 ${percent(value)}%`; break;
    case 'def_down': detail=` · 防御力 -${percent(value)}%`; break;
    case 'spd_up': detail=` · 速度 +${percent(value)}%`; break;
    case 'spd_down': detail=` · 速度 -${percent(value)}%`; break;
    case 'crit_up': detail=` · 暴击率 +${percent(value)}%`; break;
    case 'undying': detail=' · 抵挡 1 次致命伤并恢复 24% 气血'; break;
    case 'thorns': detail=` · 受直接伤害时反弹 ${percent(value)}% 真伤`; break;
    case 'regen': detail=` · 每轮末恢复 ${percent(value)}% 气血上限`; break;
    case 'shield': detail=` ${fmt(value)} · 优先吸收伤害（上限为气血上限 48%）`; break;
  }
  return `<span class="${tone}">${statusLabel(s)}${detail} · ${term}</span>`;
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
  return [l.split?'split':'',l.stack?'portrait':'',l.short?'shallow':'',l.lateral?'lateral':'',l.lane<135?'narrow':'',l.lane<110?'slim-plates':'',l.unitH<76?'mini':''].join(' ');
}
export function resizeArena(el:HTMLElement,l:BattleLayout) {
  const modes=stageStyle(l).split(' ');
  for(const c of ['split','portrait','shallow','lateral','narrow','slim-plates','mini']) el.classList.toggle(c,modes.includes(c));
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
        <button class="pile-pill" id="btn-open-exhaust-pile" title="消耗堆（本场移出）与弃牌堆（抽空洗回）">耗 <b id="exhaust-pile-cnt"></b> · 弃 <b id="discard-pile-cnt"></b></button>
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
      <span>${alerts.length>1?`${alerts.length} 道敌方绝技`:i.skillName}<small>${alerts.length>1?'查看敌情':unitName(s,i.uid)+' · '+targetTag(i)}</small></span></span>`).join('')}`);
  const compactItems:string[]=[];
  if(p) compactItems.push(`<span class="cw-own">己阵·${p.name.slice(0,4)} 余${p.turnsLeft}</span>`);
  if(g) compactItems.push(`<span class="cw-guard">护法·${g.name.slice(0,4)}</span>`);
  if(e) compactItems.push(`<span class="cw-foe">敌阵·${e.name.slice(0,4)} 余${e.turnsLeft}</span>`);
  if(alerts.length) compactItems.push(`<span class="cw-danger">危 ${alerts.length}</span>`);
  markup(document.getElementById('battle-compact-wing'),compactItems.join(''));
}

// Keep the health and shield tracks mounted across hits, so their delayed
// traces exhibit the exact size of each impact without reflowing the plate.
export function mountUnitPlate(el:HTMLElement,u:BattleUnit) {
  el.className=`battle-unit-ov ${u.team}${u.isBoss?' commander-plate':''}`;
  el.dataset.uid=u.uid;
  el.innerHTML=`<i class="bu-preview-ring" data-ring-uid="${u.uid}"></i>
    <span class="bu-band"><span class="bu-signs"></span><span class="bu-creation"></span><span class="bu-statuses"></span></span>
    <span class="bu-plate"><span class="bu-legend"><b>${DEITIES[u.deityId].name}</b><span class="bu-hp-num"></span></span>
      <i class="bu-hp-track"><i class="bu-echo"></i><i class="bu-hp-fill"></i><i class="bu-shield-fill"></i></i>
      <i class="bu-rage-track"><i class="bu-rage-fill"></i></i></span>`;
}
export function syncUnitPlate(el:HTMLElement,u:BattleUnit,d:VisibleUnit,eff:LiveEffects) {
  const max=Math.max(1,d.maxHp);
  const anchor=eff.playerArray?.anchorUid===u.uid||eff.enemyArray?.anchorUid===u.uid;
  const life=d.creationStacks??0;
  const groups=statusGroups(d.statuses);
  syncStatusBand(el,u,d,groups,anchor);
  const hpEl=el.querySelector<HTMLElement>('.bu-hp-num');
  const hpLen=String(d.hp).length+(d.shield?1+String(d.shield).length:0);
  markup(hpEl,`<span>${d.hp}</span>${d.shield?`<em>${icon('shield')}+${d.shield}</em>`:''}`);
  hpEl?.classList.toggle('dense',hpLen>=10);
  hpEl?.classList.toggle('ultra-dense',hpLen>=12);
  el.classList.toggle('has-shield',!!d.shield);
  el.classList.toggle('full-rage',d.rage>=100);
  el.classList.toggle('endangered',d.alive && d.hp<=max*.23);
  el.classList.toggle('is-gone',!d.alive);
  const summary=groups.map(g=>` · ${g.name} ${g.list.length} 项 · ${g.list.map(statusLabel).join('、')}`).join('');
  el.setAttribute('aria-label',`${u.team==='player'?'我方':'敌方'} · ${DEITIES[u.deityId].name} · 气血 ${d.hp} · 护盾 ${d.shield} · 怒气 ${d.rage}${d.intent?' · '+d.intent.skillName+' · '+intentSummary(d.intent):''}${life?' · 造化 '+life+'层':''}${summary}`);
  el.style.setProperty('--hp',String(clampHp(d.hp,max)));
  el.style.setProperty('--guard',String(clampHp(d.shield,max)));
  el.style.setProperty('--rage',String(clampHp(d.rage,100)));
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
  el.style.setProperty('--hp',String(clampHp(b.hp,b.maxHp)));
  markup(document.getElementById('boss-hp-txt'),`${fmt(b.hp)} / ${fmt(b.maxHp)}`);
  markup(document.getElementById('boss-phase-txt'),maxPhase>1?`${b.bossPhase} 阶`:'');
}

export function currentCardDetail(c:CombatCardInstance,p:CardPlayPreview,armed:boolean,canTuck:boolean,power:number,used=false) {
  const source=c.category==='treasure'?TREASURES[c.sourceId]?.name:
    c.category==='deity'?DEITIES[c.sourceId]?.name:undefined;
  const prefix=source&&!c.name.includes(source)?source+' · ':'';
  return `<section class="card-preview-callout ${p.playable?'':'locked'} ${armed?'armed':''}">
    <header>${seal(kinds[c.category])}<b>${c.name}</b><span>${c.cost} 灵力 · ${c.reusable?'循环':'消耗'}</span></header>
    <div class="preview-copy" tabindex="0"><p><b class="preview-rating">${prefix}战力 ${fmt(power)}</b> ${formatSkillText(c.desc)}</p>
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
  const endlessDecay=s.stageId.startsWith('endless-') && s.round>5
    ? Math.round((1-Math.max(.34,1-(s.round-5)*.11))*100) : 0;
  const zhaoPlayer=s.units.some(u=>u.team==='player'&&u.deityId==='zhao_gongming'&&u.alive);
  const zhaoEnemy=s.units.some(u=>u.team==='enemy'&&u.deityId==='zhao_gongming'&&u.alive);
  return `<div class="orders-intro"><b>${stage.chapter===6?'':stage.id+' · '}${stage.name}</b><p>${stage.tacticalTip}</p>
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
          <small>${d.alive&&d.intent?targetTag(d.intent)+' · ':''}气血 ${fmt(d.hp)} · 怒气 ${d.rage}${d.creationStacks?` · 造化 ${d.creationStacks} 层`:''}</small>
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
    <p class="hint">智能出牌会根据局势安排手牌。切换手动后，点选再打出，或直接向上拖动。每轮可免费换一张，未用的手牌留在手中。点击战场上的神将可以查看详情。</p>`;
}

export function battleDossier(u:BattleUnit,d:VisibleUnit,gl:GlEngine,st?:BattleState) {
  const v=DEITIES[u.deityId];
  const shield=d.statuses.find(t=>t.kind==='shield');
  const chips=statusGroups(d.statuses).map((g,index)=>`<section class="war-status status-set ${g.tone}">
    <h4>${g.name} ${g.list.length} 项${index===0?'<small>按种类计，护盾与造化另列</small>':''}</h4>
    ${g.list.map(statusDetail).join('')}</section>`).join('');
  const wealth=st && (u.deityId==='zhao_gongming' || st.units.some(x=>x.team===u.team&&x.deityId==='zhao_gongming'&&x.alive))
    ? (u.team==='player' ? st.zhaoWealthStacks : st.enemyWealthStacks??0) : null;
  const wealthTag=wealth!==null?`<span class="good">财气 ${wealth}/6 层 · 全队增攻 +${Math.min(18,Math.floor(wealth/2)*6)}%（满 2 层可供专属技赐予不屈）</span>`:'';
  const bossRule=u.isBoss?`<div class="battle-alert"><b>首领霸体</b><p>① 眩晕/封法转为降攻 20% + 破甲 15%（2 轮） · ② 每轮至多削怒 ${BOSS_DRAIN_LIMIT} 点 · ③ 半血进入第二阶段获得 16% 护盾并永久增攻 15%</p></div>`:'';
  return `<div class="dossier-top">${portrait(gl,'deity',u.deityId,'card',u.awakened)}
    <section><h3>${v.name} · ${u.level} 级${d.alive?'':' · 已离场'}</h3>
      <p>${deityAspect(u.deityId,u.awakened).title} · ${DEITY_PATH_INFO[u.path].name} · ${ELEMENT_INFO[u.element].name}系</p>
      <p class="dossier-readout"><span>气血 ${fmt(d.hp)}/${fmt(d.maxHp)}</span><span>护盾 ${fmt(d.shield)}</span><span>怒气 ${d.rage}</span></p>
      <small class="dossier-readout"><span>基础攻击 ${u.atk}</span><span>防御 ${u.def}</span><span>速度 ${u.spd}</span></small>
    </section></div>
    ${d.intent&&d.alive?liveIntent(d.intent):''}
    <div class="war-status">${d.creationStacks?`<span class="good">造化 ${d.creationStacks}/${CREATION_MAX} · 直伤减 8%${d.creationStacks>=3?' · 轮末回血 6%':' · 3 层回春'}${d.creationStacks===CREATION_MAX?' · 可抵挡致命伤并回血 30%':' · 满层免死'}</span>`:''}${wealthTag}${shield?statusDetail(shield):''}</div>
    ${chips}
    ${bossRule}
    <div class="reading-orders">${[v.passive,v.basic,v.ultimate,...(u.team==='player'?[v.exclusive.skill]:[])].map((skill,i)=>
      `<section><h3>${['被动','普攻','绝技','专属技'][i]} · ${skill.name}</h3>
        <p>${formatSkillText('vfx' in skill?getSkillDescription(skill,u.skillLv):skill.desc)}</p></section>`).join('')}
      ${u.awakened?`<section><h3>证道 · ${AWAKENING_GIFTS[u.deityId].name}</h3><p>${formatSkillText(AWAKENING_GIFTS[u.deityId].desc)}</p></section>`:''}</div>`;
}
