import { describe, expect, it } from 'vitest';
import { CAMPAIGN_STAGES } from '../../data/campaign';
import { DEITIES, PLAYABLE_DEITY_IDS } from '../../data/deities';
import { assess, AXES } from '../skillValue';
import { deityAspect } from '../../data/apotheosis';
import { ALL_SCROLL_IDS } from '../../data/scrolls';
import { ALL_TREASURE_IDS, computeResonance, TREASURES } from '../../data/treasures';
import { createBattleState } from '../battleEngine';
import { forecastGrowth, purchaseGrowth } from '../growth';
import { cardPower, formationPower, tacticPower } from '../power';
import { createFreshSave } from '../saveManager';

describe('战力只读估算',()=>{
  it('counts a single collector for each status, excluding non-attacking healers',()=>{
    const s=createFreshSave(0);
    const heroes=['hong_haier','nuwa','tang_sanzang','tieshan','sha_wujing','nezha'];
    for (const id of heroes) s.roster[id]={id,level:50,realm:4,stars:5,skillLv:5,awakened:true};
    s.formation=heroes.slice(0,2);
    expect(formationPower(s).links.some(l=>l.name.includes('火引'))).toBe(false);
    s.formation=heroes;
    const links=formationPower(s).links;
    expect(links.filter(l=>l.name.includes('借风引火'))).toHaveLength(1);
    expect(links.filter(l=>l.name.includes('戒印'))).toHaveLength(1);
  });
  it('reconciles five channels across the whole roster and preserves overlapping tiers',()=>{
    const tiers:Record<string,number[]>={};
    for(const id of PLAYABLE_DEITY_IDS){
      const trained={id,level:50,realm:4,stars:5,skillLv:5,awakened:true};
      const result=assess(trained);
      const tier=deityAspect(id,true).tier;
      (tiers[tier]??=[]).push(result.total);
      expect(result.total).toBe(AXES.reduce((n,k)=>n+result.profile[k],0));
      expect(result.total).toBeGreaterThan(assess({...trained,awakened:false}).total);
      expect(AXES.every(k=>result.profile[k]>=0)).toBe(true);
      if(id==='nuwa'){
        expect(result.profile.strike).toBe(0);
        expect(result.profile.aid).toBeGreaterThan(result.profile.guard);
      }
    }
    const avg=(x:number[])=>x.reduce((a,b)=>a+b)/x.length;
    expect(avg(tiers.太初)).toBeGreaterThan(avg(tiers.天曜));
    expect(Math.max(...tiers.天曜)).toBeGreaterThan(Math.min(...tiers.太初));
    expect(avg(tiers.天曜)).toBeGreaterThan(avg(tiers.神品));
  });
  it('values the actual core, columns and cross-hero primers, even across intentional gaps',()=>{
    const s=createFreshSave(0);
    s.formation=['pangu','ao_bing',null,'hou_yi','nuwa','wen_zhong'];
    for(const id of s.formation)if(id)s.roster[id]={id,level:50,realm:4,stars:5,skillLv:5,awakened:true};
    const linked=formationPower(s);
    const {state}=createBattleState(CAMPAIGN_STAGES[0],s,31);
    const core=state.units.find(u=>u.statuses.some(st=>st.kind==='heartlink'))!;
    expect(linked.links.map(l=>l.name)).toContain('补天契 · '+DEITIES[core.deityId].name);
    expect(linked.links.filter(l=>l.name.startsWith('感电'))).toHaveLength(1);
    expect(linked.bonds).toBe([...linked.characterBonds,...linked.links].reduce((n,l)=>n+l.score,0));
    [s.formation[0],s.formation[3]]=[s.formation[3],s.formation[0]];
    const swapped=formationPower(s);
    expect(swapped.deities).toBe(linked.deities);
    expect(swapped.total).toBeLessThan(linked.total);
    expect(swapped.links.some(l=>l.name.startsWith('擎天代受'))).toBe(false);
  });
  it('quotes a base rating even for an uncollected card',()=>{
    const s=createFreshSave(1),before=structuredClone(s);
    for(const [kind,ids] of [['deity',PLAYABLE_DEITY_IDS],['treasure',ALL_TREASURE_IDS],['scroll',ALL_SCROLL_IDS]] as const) {
      for(const id of ids) {
        const {body,tactic,total}=cardPower(s,kind,id);
        expect(Number.isSafeInteger(tactic)&&tactic>0,id).toBe(true);
        expect(total,id).toBe(body+tactic);
        expect(kind==='scroll'||body>0,id).toBe(true);
      }
    }
    expect(s).toEqual(before);
  });
  it('reconciles the actual tactical deck and avoids crediting innate cards twice',()=>{
    const s=createFreshSave(0);
    s.unlockedScrolls=[...ALL_SCROLL_IDS];
    for (let i=0;i<ALL_SCROLL_IDS.length;i++) {
      s.deckScrolls=Array.from({length:4},(_,j)=>ALL_SCROLL_IDS[(i+j)%ALL_SCROLL_IDS.length]);
      const {state}=createBattleState(CAMPAIGN_STAGES[0],s,30);
      const p=formationPower(s);
      const deck=[...state.drawPile,...state.hand];
      expect(deck).toHaveLength(12);
      expect(p.deck).toBe(deck.reduce((sum,c)=>sum+tacticPower(s,c.category,c.sourceId),0));
      const cards=deck.map(c=>cardPower(s,c.category==='deity'||c.category==='treasure'?c.category:'scroll',c.sourceId));
      expect(p.total).toBe(cards.reduce((sum,c)=>sum+c.total,0)+p.resonance+p.bonds);
      expect(p.total).toBe(p.deities+p.treasures+p.deck+p.resonance+p.bonds);
    }
  });
  it('counts the sixth exclusive and fourth active exactly once and matches real opening cards',()=>{
    const s=createFreshSave(0);
    s.roster.sun_wukong={...s.roster.nezha,id:'sun_wukong'};
    s.formation[2]='sun_wukong';
    s.treasures.xuanyuan_sword={id:'xuanyuan_sword',level:1,refine:1};
    s.equippedTreasures[3]='xuanyuan_sword';
    const {state}=createBattleState(CAMPAIGN_STAGES[0],s,42);
    const cards=[...state.drawPile,...state.hand];
    expect(cards).toHaveLength(14);
    expect(state.hand).toHaveLength(4);
    expect(formationPower(s).deck).toBe(cards.reduce((sum,c)=>sum+tacticPower(s,c.category,c.sourceId),0));
    expect(state.resonance.pattern).toBe('2-1-1');
    expect(formationPower(s).total).toBeGreaterThan(formationPower(createFreshSave(0)).total);
  });
  it.each(['4-0-0','3-1-0','2-2-0','2-1-1'])('four relics resolve %s independently of order',pattern=>{
    const paths=['martial','immortal','mystic'] as const;
    const counts=pattern.split('-').map(Number);
    for (let i=0;i<3;i++) {
      const ids=counts.flatMap((n,j)=>ALL_TREASURE_IDS.filter(id=>TREASURES[id].path===paths[(i+j)%3]).slice(0,n));
      const r=computeResonance(ids);
      expect(r.pattern).toBe(pattern);
      expect(computeResonance([...ids].reverse())).toEqual(r);
      expect(!!r.triSynergyBonus).toBe(pattern==='2-1-1');
      for (const path of paths) {
        expect(r.perPathBonus[path].atkPct>0).toBe(r.counts[path]>0);
        for(let j=0;j<4;j++) expect(r.perPathBonus[path].atkPct)
          .toBeGreaterThanOrEqual(computeResonance(ids.filter((_,index)=>index!==j)).perPathBonus[path].atkPct);
      }
    }
  });
  it('only counts deployed identities, effective resonance paths and enabled passives',()=>{
    const s=createFreshSave(0);
    s.formation=['nezha',null,null,null,null,null];
    s.equippedTreasures=[null,null,null];
    s.deckScrolls=[];
    const bare=formationPower(s);
    expect(bare.total).toBe(cardPower(s,'deity','nezha').total);
    s.formation[1]='nezha';
    expect(formationPower(s)).toEqual(bare);
    s.treasures.luo_shu_hetu={id:'luo_shu_hetu',level:2,refine:1};
    s.equippedTreasures=['luo_shu_hetu','luo_shu_hetu',null];
    const idle=formationPower(s);
    expect(idle.treasures).toBe(0);
    s.deckScrolls=['array_bagua','array_bagua'];
    const live=formationPower(s);
    expect(live.treasures).toBe(cardPower(s,'treasure','luo_shu_hetu').body);
    expect(live.manuscripts).toBe(cardPower(s,'scroll','array_bagua').total);
    s.equippedTreasures=['fantian_yin',null,null];
    expect(formationPower(s).resonance).toBeGreaterThan(0);
    s.formation[1]='yang_jian';
    expect(formationPower(s).bonds).toBeGreaterThan(0);
  });
  it('matches exact approved purchases, including benched heroes and multi-level breakthroughs',()=>{
    const s=createFreshSave(0);
    s.gold=120000;
    for (const [kind,id] of [['deity','nezha'],['treasure','fantian_yin'],['deity','sun_wukong']] as const){
      if(id==='sun_wukong')s.roster[id]={id,level:1,stars:1,realm:0,skillLv:1};
      for(const target of [5,10,11,20]){
        const q=forecastGrowth(s,kind,id,target)!;
        const gain=q.gains.find(g=>g.label==='战力')!;
        expect(gain.before).toBe(cardPower(s,kind,id).total);
        expect(q.party.before).toBe(formationPower(s).total);
        expect(purchaseGrowth(s,q)).toBe(true);
        expect(q.party.after).toBe(formationPower(s).total);
        expect(gain.after).toBe(cardPower(s,kind,id).total);
        expect(gain.after).toBeGreaterThan(gain.before);
        expect(q.party.after>q.party.before).toBe(id!=='sun_wukong');
      }
    }
  });
  it('keeps growth non-decreasing for every level of each available card',()=>{
    const s=createFreshSave(0);
    for (const [kind,ids] of [['deity',PLAYABLE_DEITY_IDS],['treasure',ALL_TREASURE_IDS]] as const){
      for(const id of ids){
        s.gold=20000;
        if(kind==='deity')s.roster[id]={id,level:1,stars:1,realm:0,skillLv:1};
        else s.treasures[id]={id,level:1,refine:1};
        const cap=kind==='deity'?50:20;
        for(let t=2;t<=cap;t++){
          const q=forecastGrowth(s,kind,id,t)!;
          const rating=cardPower(s,kind,id).total;
          expect(purchaseGrowth(s,q)).toBe(true);
          expect(cardPower(s,kind,id).total,id+' '+t).toBeGreaterThan(rating);
        }
      }
    }
  });
});
