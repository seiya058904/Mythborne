import { describe, expect, it } from 'vitest';
import { createBattleState } from '../../engine/battleEngine';
import { createFreshSave } from '../../engine/saveManager';
import { CAMPAIGN_STAGES } from '../../data/campaign';
import { computeSynergies } from '../../engine/bonds';
import type { StatusEffect, StatusKind } from '../../types';
import { battleDossier, currentCardDetail, syncUnitPlate, type VisibleUnit } from '../battleHud';
import { getScrollsByCategory } from '../../data/scrolls';
import type { GlEngine } from '../../render/glEngine';

const { state } = createBattleState(CAMPAIGN_STAGES[8], createFreshSave(0), 417);
const unit = state.units.find(u => u.intent?.lockType === 'lock_unit' && u.intent.targetSlots.length)!;
const status = (kind:StatusKind, stacks=1):StatusEffect => ({
  id:kind, kind, stacks, turns:1, value:1, sourceId:unit.uid,
});

function plate(changes:Partial<VisibleUnit>,lane=226,lateral=false) {
  const tracks:Record<string,string> = {};
  const classList = { toggle() {} };
  const style={setProperty(key:string,value:string) { tracks[key]=value; }};
  const parts:Record<string,{innerHTML:string;classList:typeof classList;style:typeof style}> = {};
  const el = {
    classList,
    closest() { return {style:{getPropertyValue:()=>lane+'px'},classList:{contains:(key:string)=>lateral&&key==='lateral'}}; },
    querySelector(key:string) { return parts[key] ??= {innerHTML:'',classList,style}; },
    setAttribute(key:string,value:string) { tracks[key]=value; },
    style:{ setProperty(key:string,value:string) {
      if (['--hp','--guard','--rage'].includes(key)) throw Error('Track values belong on fills');
      tracks[key]=value;
    } },
  };
  syncUnitPlate(el as unknown as HTMLElement,unit,{ ...unit,shield:0,...changes },
    {playerArray:null,enemyArray:null,playerGuardian:null});
  return {tracks,html:(key:string)=>parts['.bu-'+key].innerHTML};
}

describe('战场状态与血牌',()=>{
  it('wraps whole move names and rage notes without losing the preview or actions',()=>{
    const card={...state.hand[0],category:'deity' as const,sourceId:'luohou',name:'弑神破军',desc:'对敌方一排造成火伤。'};
    const summaryText='覆盖罗睺本轮【普攻·弑神枪】 → 【弑神破军】（保留15怒）';
    const preview={playable:true,cardUid:card.uid,beneficiaryUids:[],targetUids:[],summaryText};
    const html=currentCardDetail(card,preview,true,true,2739);
    expect(html.replace(/<[^>]+>/g,'')).toContain(summaryText);
    for(const phrase of ['【普攻·弑神枪】','【弑神破军】','（保留15怒）']) {
      expect(html).toContain('<span>'+phrase+'</span>');
    }
    expect(html.match(/data-card-order=/g)).toHaveLength(3);
  });
  it('explains each guardian trigger once and preserves new preview information',()=>{
    const wards=getScrollsByCategory('guardian');
    expect(wards.length).toBeGreaterThanOrEqual(5);
    for(const w of wards){
      const trigger=w.guardianSpec!.triggerDesc;
      const card={...w,category:'guardian' as const,sourceId:w.id,uid:w.id,reusable:false};
      const preview={playable:true,cardUid:w.id,beneficiaryUids:[],targetUids:[],summaryText:'伏置护法：'+trigger};
      const html=currentCardDetail(card,preview,true,true,352);
      expect(html.split('触发。')).toHaveLength(2);
      expect(html).not.toContain('伏置护法：');
      expect(currentCardDetail(card,{...preview,summaryText:'本轮回灵'},true,true,352)).toContain('本轮回灵');
    }
  });
  it('keeps an exact guard value independent from remaining life',()=>{
    const {tracks,html}=plate({maxHp:200000,hp:10000,shield:88218,rage:75});
    expect(tracks).toMatchObject({'--hp':'0.05','--guard':'0.44109','--rage':'0.75'});
    expect(html('hp-num')).toContain('10000');
    expect(html('hp-num')).toContain('sigil-shield');
    expect(html('hp-num')).toContain('+88218');
  });
  it('keeps lock, control and creation visible when routine boosts compete for space',()=>{
    const statuses=[status('def_up'),status('shield'),status('seal'),status('stun')];
    const {tracks,html}=plate({creationStacks:3,statuses,intent:{...unit.intent!,isDanger:false}});
    expect(html('statuses')).toMatch(/增1.*减2.*眩晕/s);
    expect(html('statuses')).not.toContain('护盾');
    expect(html('creation')).toContain('造化3层');
    expect(tracks['aria-label']).toMatch(/锁定神将.*造化 3层.*增益 1 项.*护体.*减益 2 项.*眩晕、封法/);
    expect(statuses[0].kind).toBe('def_up');
  });
  it('reserves overhead space for status effects while keeping the target in the dossier',()=>{
    const intent={...unit.intent!,isDanger:false,targetSlots:[2]};
    const statuses=[status('def_up'),status('burn'),status('duel',2),status('seal'),status('undying'),status('stun')];
    for(const [lane,count] of [[226,2],[113,2],[90,1],[67,0]] as const) {
      const {html,tracks}=plate({intent,statuses},lane);
      expect(html('signs')).toBe('');
      expect(tracks['aria-label']).toContain('锁定神将 · 前右');
      expect(html('statuses')).toMatch(/增2.*减4/s);
      expect(html('statuses').match(/<i class=/g)?.length??0).toBe(count);
      if(count) expect(html('statuses')).toContain('眩晕');
      if(count===2) expect(html('statuses')).toContain('不屈');
      expect(html('statuses')).not.toContain('two-rows');
    }
    const danger=plate({intent:{...intent,isDanger:true},statuses});
    expect(danger.html('signs')).toContain('>危<');
    expect(danger.html('signs')).not.toContain('前右');
    expect(danger.html('statuses')).toMatch(/增2.*不屈.*减4.*眩晕/s);
  });
  it('counts the same buffs and debuffs on the plate and in details, with shields separate',()=>{
    const statuses=[status('shield'),status('tailwind'),status('kindling'),status('sutra'),status('penance'),status('burn',3)];
    const visible={...unit,statuses,shield:100,intent:{...unit.intent!,targetSlots:[2],isDanger:false}};
    const {html,tracks}=plate(visible);
    expect(html('statuses')).toMatch(/增2.*净衣.*减3.*火引/s);
    expect(tracks['aria-label']).toContain('灼烧 3层');
    const dossier=battleDossier(unit,visible,{cardFrames:{}} as GlEngine);
    expect(dossier).toMatch(/前右.*护盾 1.*增益 2 项.*净衣.*借风.*减益 3 项.*火引.*戒印.*灼烧 3层/s);
  });
  it('describes the extra ignition only for the team that brought the family',()=>{
    const playerSynergies=computeSynergies(['niu_mowang','tieshan','hong_haier']);
    const from=(sourceId:string)=>battleDossier(unit,{...unit,shield:0,statuses:[
      {...status('tailwind'),sourceId},{...status('kindling'),sourceId}
    ]},{cardFrames:{}} as GlEngine,{...state,playerSynergies});
    expect(from(state.units.find(u=>u.team==='player')!.uid).replace(/<[^>]+>/g,'')).toMatch(/多点燃 1 人.*引爆伤害 \+50%/s);
    expect(from(unit.uid)).not.toContain('火焰山');
  });
  it('fits only complete priority labels and keeps every effect available on inspection',()=>{
    const statuses=[status('wet'),status('seal'),status('duel',2),status('stun'),status('penance')];
    const {html}=plate({statuses,intent:{...unit.intent!,isDanger:false}},453);
    expect(html('statuses')).toMatch(/减5.*眩晕.*封法.*斗痕.*戒印/s);
    expect(html('statuses')).not.toContain('潮湿');
  });
  it('keeps expiry, stack limits and effects together without timing the permanent pact',()=>{
    const statuses=[
      {...status('shield'),turns:3,value:15128},status('heartlink',3),
      {...status('def_up'),value:.24,turns:2},status('stun'),status('burn',3),
    ];
    const markup=battleDossier(unit,{...unit,statuses,shield:15128},{cardFrames:{}} as GlEngine);
    const rows=markup.split('<div class="effect-line').slice(1).map(block=>block.split('</div>')[0]);
    expect(rows).toHaveLength(statuses.length);
    for (const row of rows) {
      expect(row).toMatch(/effect-name.*effect-term.*effect-rule/s);
      expect(row).not.toContain('${');
    }
    const text=rows.map(row=>row.replace(/<[^>]+>/g,''));
    expect(text[0]).toMatch(/护盾 15,128.*余 3 轮.*100%/s);
    expect(text[1]).toMatch(/补天契 · 3\/3 层.*女娲在阵时生效，不可驱散.*当前直伤 \+27%.*满契急救.*女娲证道后.*满契且蓄势/s);
    expect(rows[1]).toMatch(/当前直伤.*<details class="pact-rules">.*<summary>.*展开.*35%.*18%.*35 怒.*70%.*12 怒.*\+60%/s);
    expect(text[1]).not.toMatch(/余 \d+ 轮/);
    expect(text[2]).toMatch(/护体.*余 2 轮.*受到伤害降低 24%/s);
    expect(text[3]).toMatch(/眩晕.*余 1 轮.*无法行动/s);
    expect(text[4]).toContain('灼烧 3层');
  });
  it('keeps two-digit totals with danger, creation and a complete inspection on the tightest lanes',()=>{
    const statuses=(['def_up','atk_up','spd_up','thorns','regen','crit_up','heartlink','reserve','sutra','taunt',
      'stun','seal','burn','wet','shock','kindling','penance','def_down','spd_down','atk_down','weak_spot'] as const).map(k=>status(k));
    for(const [lane,lateral] of [[67,false],[233,true]] as const) {
      const {html,tracks}=plate({statuses,intent:{...unit.intent!,isDanger:true},creationStacks:3},lane,lateral);
      expect(html('statuses')).toMatch(/增10.*减11/s);
      expect(html('statuses')).not.toContain('<i ');
      expect(html('signs')).toContain('>危<');
      expect(html('creation')).toContain('造化3层');
      expect(tracks['aria-label']).toMatch(/增益 10 项.*净衣.*减益 11 项.*眩晕、封法/);
    }
  });
  it('explains capped burn layers, conduction and Wukong’s stacked defence bypass',()=>{
    const statuses=[status('shock'),status('burn'),status('duel',3)];
    const html=battleDossier(unit,{...unit,statuses,shield:0},{cardFrames:{}} as GlEngine);
    const text=html.replace(/<[^>]+>/g,'');
    expect(text).toMatch(/每层.*5\.5%.*施加时攻击力限制.*灵宝增幅/);
    expect(text).toContain('雷震子的传导与土系「震岳崩岩」。水雷感电需要潮湿');
    expect(text).toMatch(/增伤 126%，无视 80% 防御。前两层每层无视 30%，3 层起无视 80%/);
  });
  it('shows a single source inline and keeps per-source amounts for combined or capped bonuses',()=>{
    const statuses:StatusEffect[]=[
      {...status('lifesteal'),value:.25,sources:[{sourceId:'art_aegis_bell',value:.25,turns:1}]},
      {...status('atk_up'),turns:2,value:.55,sources:[
        {sourceId:'art_battle_drum',value:.25,turns:1},{sourceId:'art_divine_focus',value:.30,turns:2},
      ]},
      {...status('def_up'),value:.8,sources:[{sourceId:'merit_golden_lotus',value:.9,turns:1}]},
    ];
    const html=battleDossier(unit,{...unit,statuses,shield:0},{cardFrames:{}} as GlEngine,state);
    expect(html).toContain('来自噬血诀');
    expect(html.match(/查看来源/g)).toHaveLength(2);
    expect(html).toMatch(/查看来源 · 2 份.*天鼓催征.*25%.*余 1 轮.*兵主加持.*30%.*余 2 轮/s);
    expect(html).toMatch(/查看来源 · 1 份 · 已达上限.*90%/s);
  });
  it('clamps the track geometry even for overkill and a missing maximum',()=>{
    const {tracks,html}=plate({maxHp:0,hp:-7,shield:0,rage:103});
    expect(tracks).toMatchObject({'--hp':'0','--guard':'0','--rage':'1'});
    expect(html('hp-num')).not.toContain('sigil-shield');
  });
});
