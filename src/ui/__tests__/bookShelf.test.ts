import { describe, expect, it } from 'vitest';
import { createFreshSave } from '../../engine/saveManager';
import { allIds, entry, wornLabel } from '../catalogue';
import { findCards } from '../bookShelf';
import atlas from '../../../public/assets/props_atlas.json';
import { scrollIcon } from '../ornament';
import { deityPowerAxes } from '../powerDisplay';

const empty={status:'', group:'', tier:'', faction:'', element:'', role:'', order:'', query:''};
describe('The illustrated register',()=>{
  it('replaces only the legacy bell with red jade in both the hand and the register',()=>{
    for(const id of allIds.scroll){
      const {frame,rim}=scrollIcon(id,atlas.frames);
      const gem=id==='art_aegis_bell';
      const key=gem?'prop_stone_red':'prop_scroll_'+id;
      expect(frame,id).toBeDefined();
      expect(frame,id).toBe(atlas.frames[key as keyof typeof atlas.frames]);
      expect(!!rim,id).toBe(gem);
    }
  });
  it('gives each form a short opening hint and keeps all five power explanations available',()=>{
    const s=createFreshSave(0);
    const hints=new Set<string>();
    for(const id of allIds.deity)for(const awakened of [false,true]) {
      s.roster[id]={id,level:50,stars:5,skillLv:5,realm:4,awakened};
      const html=deityPowerAxes(s,id);
      const line=html.match(/data-explain="play"><strong>打法<\/strong>([^<]+)/)?.[1];
      expect(line,id).toBeTruthy();
      expect(line!.length,id).toBeLessThanOrEqual(20);
      if(id==='nuwa')expect(line!.includes('救全队')).toBe(awakened);
      expect(html.match(/data-axis=/g)).toHaveLength(5);
      expect(html.match(/data-explain=/g)).toHaveLength(6);
      if(!awakened)hints.add(line!);
    }
    expect(hints.size).toBe(allIds.deity.length);
  });
  for(const kind of ['deity','treasure','scroll'] as const) {
    it(`filters ${kind} by actual unlocks and slots and sorts by card power without changing the collection`,()=>{
      const s=createFreshSave(0);
      const cards=allIds[kind].map(id=>entry(s,kind,id));
      const original=cards.slice();
      const owned=findCards(cards,kind,{...empty,status:'已拥有'});
      const equipped=findCards(cards,kind,{...empty,status:'已'+wornLabel[kind]});
      const locked=findCards(cards,kind,{...empty,status:'未解锁'});
      const reserves=findCards(cards,kind,{...empty,status:'未选用'});
      expect(equipped.every(c=>c.slot>=0 && c.owned)).toBe(true);
      expect(new Set([...equipped,...reserves])).toEqual(new Set(owned));
      expect(locked.length+owned.length).toBe(cards.length);
      const byPower=findCards(cards,kind,{...empty,order:'战力'});
      expect(byPower.every((o,i)=>!i||byPower[i-1].power>=o.power)).toBe(true);
      expect(cards).toEqual(original);
    });
  }
  it('keeps breakthroughs visible while a form is affordable, and sorts finishes independently of birth rarity',()=>{
    const s=createFreshSave(0);
    s.daoSource=9; s.gold=200000;
    for(const id of ['ao_bing','laojun','yunxiao'])s.roster[id]={id,level:45,stars:5,skillLv:5,realm:4};
    const eligible=entry(s,'deity','laojun');
    for(const status of ['可证道','可突破'])expect(findCards([eligible],'deity',{...empty,status})).toEqual([eligible]);
    const forms=['laojun','ao_bing','yunxiao'].map(id=>{
      s.roster[id].awakened=true;
      return entry(s,'deity',id);
    });
    expect(findCards(forms,'deity',{...empty,order:'品阶'}).map(o=>o.tier)).toEqual(['太初','天曜','神品']);
  });
  it('combines effect text, element, path, role, affiliation and affordable milestones',()=>{
    const file=createFreshSave(0);
    file.gold=50000;
    const cards=allIds.deity.map(id=>entry(file,'deity',id));
    const n=cards.find(o=>o.id==='nezha')!;
    const filter={...empty,group:n.group,element:n.tags[2],role:n.role,faction:n.faction,status:'可突破',query:' 火尖枪 '};
    expect(findCards(cards,'deity',filter)).toEqual([n]);
    expect(findCards(cards,'deity',{...filter,element:'水'})).toEqual([]);
    file.gold=0;
    expect(findCards([entry(file,'deity','nezha')],'deity',filter)).toEqual([]);
  });
});

it('图鉴按三种职业筛选，并区分纯输出和输出型辅助',()=>{
  const save=createFreshSave(0);
  const cards=allIds.deity.map(id=>entry(save,'deity',id));
  const ids=(role:string,query='')=>findCards(cards,'deity',{...empty,role,query}).map(o=>o.id);
  expect(ids('坦克')).toHaveLength(7);
  expect(ids('辅助')).toHaveLength(13);
  expect(ids('输出')).toHaveLength(12);
  expect(ids('输出','纯输出')).toEqual(expect.arrayContaining(['sun_wukong','tongtian','luohou']));
  expect(ids('辅助','输出型辅助')).toEqual(expect.arrayContaining(['hongjun','xifang']));
  expect(ids('辅助','普通辅助')).toContain('nuwa');
});
