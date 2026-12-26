import { describe, expect, it } from 'vitest';
import { DEITIES, SUMMON_DEITY_IDS } from '../../data/deities';
import { HERO_PITY, ORIGIN_TARGETS, PACK_TIERS, heroOdds, rollPackCards } from '../../data/packs';
import { createFreshSave } from '../saveManager';

const packs = Object.values(PACK_TIERS);
const primary = (id:string) => ORIGIN_TARGETS.some(t => t.id === id);
// 92a9496 fully trained order. Repricing a card must never change its odds.
const launchOrder = {
  2: ['baize','hou_yi','yunxiao','sha_wujing','jiang_ziya','zhu_bajie','leizhenzi','shen_gongbao'],
  3: ['donghuang','sun_wukong','hong_haier','kunpeng','fuxi','yuhuang','yang_jian','nezha','xingtian','tieshan','zhao_gongming','guanyin'],
  4: ['tongtian','yuanshi','laojun','xifang','pangu','nuwa'],
};

describe('寻仙 · 单张概率与定向保底', () => {
  it('preserves launch odds and order even with a missing copy bonus', () => {
    const save = createFreshSave(0);
    for (const rarity of [2,3,4] as const) {
      const ids = launchOrder[rarity];
      expect(new Set(SUMMON_DEITY_IDS.filter(id => !primary(id) && DEITIES[id].rarity === rarity))).toEqual(new Set(ids));
      for (const missing of ids) {
        save.roster = {};
        for (const id of ids) if (id !== missing) save.roster[id] = {id,level:1,realm:0,stars:1,skillLv:1};
        const {rates} = heroOdds(save, 'bronze');
        const byId = (id:string) => rates.find(r => r.id === id)!.chance;
        const mass = ids.reduce((s,id)=>s+byId(id),0);
        const weights = ids.map((id,i)=>10+2*i+Number(id===missing));
        const sum = weights.reduce((s,n)=>s+n,0);
        ids.forEach((id,i)=>expect(byId(id)/mass,id).toBeCloseTo(weights[i]/sum,12));
        for (let i=1; i<ids.length; i++) {
          expect(byId(ids[i-1]), ids[i-1]+' vs '+ids[i]).toBeLessThan(byId(ids[i]));
        }
      }
    }
  });

  for (const pack of packs) {
    it(pack.name+' keeps the two natural chances fixed at every ordinary floor and collection state', () => {
      const save = createFreshSave(0);
      expect(pack.weights.reduce((sum,n) => sum+n, 0)).toBeCloseTo(100);
      for (const id of SUMMON_DEITY_IDS) if (!primary(id)) {
        save.roster[id] = {id,level:1,realm:0,stars:1,skillLv:1};
      }
      const prior = new Set(Object.keys(save.roster));
      for (const [epic,red] of [[0,0],[4,0],[0,59],[4,59]]) {
        save.pityEpic=epic;
        save.pityLegend=red;
        const {rates} = heroOdds(save, pack.id);
        expect(new Set(rates.map(r => r.id))).toEqual(new Set(SUMMON_DEITY_IDS));
        expect(rates.reduce((sum,r) => sum+r.chance, 0)).toBeCloseTo(1, 12);
        expect(rates.filter(r=>r.rarity===4).reduce((sum,r)=>sum+r.chance,0))
          .toBeCloseTo(red===59 ? 1 : pack.weights[4]/100, 12);
        for (const target of ORIGIN_TARGETS) {
          const p = rates.find(r=>r.id===target.id)!.chance;
          expect(p).toBeCloseTo(pack.weights[4]/100*target.share, 12);
          expect(p).toBeLessThan(rates.find(r=>r.id==='tongtian')!.chance / 5);
        }
        const roll = (rng:number) => rollPackCards(pack.id, epic, red, new Set(prior), () => rng);
        expect(roll(0).pulls.some(p=>primary(p.deityId))).toBe(false);
        const redRate = pack.weights[4]/100;
        expect(roll(1-redRate*.005).pulls.every(p=>p.deityId==='hongjun')).toBe(true);
        expect(roll(1-redRate*.02).pulls.every(p=>p.deityId==='luohou')).toBe(true);
        expect(roll(1-redRate*.026).pulls.some(p=>primary(p.deityId))).toBe(false);
      }
    });

    it(pack.name+' grants an absent target once, on the pack that crosses its goal', () => {
      const save = createFreshSave(0);
      for (const {id,goal} of ORIGIN_TARGETS) {
        save.originProgress = goal - pack.originStep - 1;
        const owned = new Set(Object.keys(save.roster));
        const draw = () => rollPackCards(pack.id, 4, HERO_PITY.red-1, owned, () => 0, save);
        expect(draw().pulls.some(p=>primary(p.deityId))).toBe(false);
        save.originProgress++;
        expect(heroOdds(save,pack.id).rates.filter(r=>r.chance>0)).toEqual([{id,rarity:4,chance:1}]);
        const result = draw();
        expect(result.nextOriginProgress).toBe(goal);
        expect(result.pulls.filter(p=>p.pityTarget)).toEqual([{deityId:id,isNew:true,pityTarget:true,rarity:4,growthGained:0}]);
        expect(result.nextPityLegend).toBe(pack.cardsPerPack-1);
        save.roster[id] = {id,level:1,realm:0,stars:1,skillLv:1};
        expect(heroOdds(save,pack.id).rates.some(r=>r.chance===1)).toBe(false);
        expect(draw().pulls.some(p=>p.pityTarget)).toBe(false);
      }
    });
  }

  it('costs within 4% across the three pack prices even when mixing free and paid packs', () => {
    const gifts = packs.reduce((sum,p) => sum + p.originStep * createFreshSave(0).freePacks[p.id], 0);
    for (const t of ORIGIN_TARGETS) {
      const budgets = packs.map(p=>Math.ceil((t.goal-gifts)/p.originStep)*p.costJade);
      expect(Math.max(...budgets)/Math.min(...budgets)).toBeLessThan(1.04);
    }
  });
});
