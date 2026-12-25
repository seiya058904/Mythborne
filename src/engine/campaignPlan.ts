import { MAX_HEROES } from './limits';
import { buildEndlessStage, CAMPAIGN_STAGES } from '../data/campaign';
import { DEITIES, RARITY_INFO, STAGE_COMPANIONS } from '../data/deities';
import { duplicateGrowth } from '../data/packs';
import { SECRET_SCROLLS } from '../data/scrolls';
import type { SaveSlotData, StageDef } from '../types';
import { deityPower } from './power';
import { computeDeityStats } from './progression';

/** Campaign chapters in V2 are open. Only the endless gate has a prerequisite. */
export function accessibleStages(save: SaveSlotData): StageDef[] {
  if (!save.clearedStages.includes('5-3')) return CAMPAIGN_STAGES;
  const floor = Math.max(1, save.endlessFloor);
  return [...CAMPAIGN_STAGES, ...(floor > 1 ? [buildEndlessStage(floor-1)] : []), buildEndlessStage(floor)];
}
export function nextStage(save: SaveSlotData): StageDef {
  const stages = accessibleStages(save);
  return stages.find(st=>!save.clearedStages.includes(st.id)) || stages[stages.length-1];
}

export function stagePrizes(save: SaveSlotData, stage: StageDef) {
  const firstClear = !save.clearedStages.includes(stage.id);
  const r = stage.rewards;
  const unlocks = Object.values(SECRET_SCROLLS).filter(sc => !save.unlockedScrolls.includes(sc.id) && (
    sc.unlockSource === `stage:${stage.id}` || (stage.chapter===6 && sc.unlockSource.startsWith('endless:') &&
      stage.stageNum >= Number(sc.unlockSource.slice(8))) || (firstClear && r.firstClearScrollId === sc.id)));
  const companion = firstClear ? STAGE_COMPANIONS[stage.id] : undefined;
  const duplicate = companion && save.roster[companion] ?
    duplicateGrowth(RARITY_INFO[DEITIES[companion].rarity].shardValue) : 0;
  return { companion, duplicate, gold:r.gold + duplicate, jade:r.jade + (firstClear ? r.firstClearJade : 0),
    firstClear, bonusPack:firstClear ? r.firstClearPack : undefined,
    bonusTreasurePack:firstClear ? r.firstClearTreasurePack : undefined, unlocks };
}

/** Preview an accessible starting point. The player always confirms the arrangement.
 * Prioritize the two strongest defensive units, a support and damage dealers.
 * Seat the defender with the best survivability opposite the greatest pressure. */
export function suggestFormation(s: SaveSlotData, st: StageDef): Array<string | null> {
  const pool = Object.values(s.roster).map(o=>({
    id:o.id, power:deityPower(o).total, stats:computeDeityStats(o), role:DEITIES[o.id].role,
  })).sort((a,b)=>b.power-a.power);
  const formation: Array<string|null> = Array(MAX_HEROES).fill(null);
  const tankScore = (v:typeof pool[number]) => v.stats.hp + v.stats.def*6 + (v.role==='tank'?v.stats.hp*.36:0);
  const front = pool.filter(v=>v.role==='tank'||v.role==='warrior').sort((a,b)=>tankScore(b)-tankScore(a)).slice(0,2);
  const support = pool.find(v=>v.role==='support');
  const back = support ? [support] : [];
  for (const u of pool) {
    if (front.length+back.length===MAX_HEROES) break;
    if (!front.includes(u) && !back.includes(u)) back.push(u);
  }
  while (back.length>3 || (front.length===0 && back.length>0)) {
    const pick = back.slice().sort((a,b)=>tankScore(b)-tankScore(a))[0];
    front.push(pick);
    back.splice(back.indexOf(pick),1);
  }
  const pressure = [0,0,0];
  for (const e of st.enemies) {
    pressure[e.slot%3] += (e.isBoss?2:1)*DEITIES[e.deityId].baseStats.atk*(e.atkMult??1);
  }
  const lanes = [1,0,2].sort((a,b)=>pressure[b]-pressure[a]);
  front.forEach((u,i)=>formation[lanes[i]]=u.id);
  back.forEach((u,i)=>formation[lanes[i]+3]=u.id);
  return formation;
}
