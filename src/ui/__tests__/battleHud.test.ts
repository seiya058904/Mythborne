import { describe, expect, it } from 'vitest';
import { createBattleState } from '../../engine/battleEngine';
import { createFreshSave } from '../../engine/saveManager';
import { CAMPAIGN_STAGES } from '../../data/campaign';
import type { StatusEffect, StatusKind } from '../../types';
import { battleDossier, syncUnitPlate, type VisibleUnit } from '../battleHud';
import type { GlEngine } from '../../render/glEngine';

const { state } = createBattleState(CAMPAIGN_STAGES[8], createFreshSave(0), 417);
const unit = state.units.find(u => u.intent?.lockType === 'lock_unit' && u.intent.targetSlots.length)!;
const status = (kind:StatusKind, stacks=1):StatusEffect => ({
  id:kind, kind, stacks, turns:1, value:1, sourceId:unit.uid,
});

function plate(changes:Partial<VisibleUnit>,lane=226,lateral=false) {
  const tracks:Record<string,string> = {};
  const classList = { toggle() {} };
  const parts:Record<string,{innerHTML:string;classList:typeof classList}> = {};
  const el = {
    classList,
    closest() { return {style:{getPropertyValue:()=>lane+'px'},classList:{contains:(key:string)=>lateral&&key==='lateral'}}; },
    querySelector(key:string) { return parts[key] ??= {innerHTML:'',classList}; },
    setAttribute(key:string,value:string) { tracks[key]=value; },
    style:{ setProperty(key:string,value:string) { tracks[key]=value; } },
  };
  syncUnitPlate(el as unknown as HTMLElement,unit,{ ...unit,shield:0,...changes },
    {playerArray:null,enemyArray:null,playerGuardian:null});
  return {tracks,html:(key:string)=>parts['.bu-'+key].innerHTML};
}

describe('战场状态与血牌',()=>{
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
  it('fits only complete priority labels and keeps every effect available on inspection',()=>{
    const statuses=[status('wet'),status('seal'),status('duel',2),status('stun'),status('penance')];
    const {html}=plate({statuses,intent:{...unit.intent!,isDanger:false}},453);
    expect(html('statuses')).toMatch(/减5.*眩晕.*封法.*斗痕.*戒印/s);
    expect(html('statuses')).not.toContain('潮湿');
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
  it('clamps the track geometry even for overkill and a missing maximum',()=>{
    const {tracks,html}=plate({maxHp:0,hp:-7,shield:0,rage:103});
    expect(tracks).toMatchObject({'--hp':'0','--guard':'0','--rage':'1'});
    expect(html('hp-num')).not.toContain('sigil-shield');
  });
});
