import { describe, expect, it } from 'vitest';
import { createFreshSave } from '../../engine/saveManager';
import { allIds, entry, wornLabel } from '../catalogue';
import { findCards } from '../bookShelf';

const empty={status:'', group:'', tier:'', faction:'', element:'', role:'', order:'', query:''};
describe('The illustrated register',()=>{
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
