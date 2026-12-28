import { DEITIES } from '../data/deities';
import { MAX_HEROES } from '../engine/limits';
import type { SaveSlotData, StageDef } from '../types';
import type { armourySheets } from './ceremonialWeapons';
import type { BattleSheet } from './glEngine';

/** Each entrance owns the whole viewport, from both sides of the arena.
 * Major schools share an atmosphere, with a distinct second-act stage. */
export function realmFor(id:string,awakened=false):['north-sea'|'genesis-sky'|'realms'|'omens'|'empyrean'|'pilgrimage'|'tutelary'|'zenith-sky'|'celestial-sky'|'celestial-dawn',number] {
  const court=['xifang','donghuang','yuhuang','kunpeng'].indexOf(id);
  if(awakened&&id==='kunpeng')return ['north-sea',0];
  if(court>=0)return [awakened?'celestial-dawn':'celestial-sky',court];
  if(id==='hongjun'||id==='luohou')return ['zenith-sky',(id==='luohou'?2:0)+Number(awakened)];
  if(id==='pangu')return ['genesis-sky',0];
  if(id==='hou_yi')return ['empyrean',0];
  if(id==='yang_jian')return ['empyrean',1];
  if(id==='nuwa')return ['empyrean',2];
  if(id==='laojun')return ['empyrean',3];
  if(id==='zhu_bajie')return ['realms',1];
  // Lotus incarnation, not the volcanic cradle of Red Boy.
  if(id==='nezha')return ['realms',2];
  if(id==='yunxiao')return ['pilgrimage',0];
  if(id==='tang_sanzang')return ['pilgrimage',1];
  if(id==='sha_wujing')return ['pilgrimage',2];
  if(id==='tieshan')return ['pilgrimage',3];
  if(id==='baize'||id==='jiang_ziya')return ['tutelary',0];
  if(id==='boss_lijing'||id==='yuanshi')return ['tutelary',1];
  // The tide panel is free now that Kunpeng has his own full-width sea.
  if(id==='zhao_gongming')return ['celestial-dawn',3];
  if(id==='ao_bing'||id==='boss_aobing')return ['tutelary',2];
  if(id==='leizhenzi')return ['tutelary',3];
  if(id==='tongtian'||id==='enemy_sky_guard')return ['omens',0];
  if(['boss_luohou','enemy_chaos_fiend','shen_gongbao','enemy_fox_spirit'].includes(id))return ['omens',1];
  if(id==='fuxi')return ['omens',2];
  if(id==='sun_wukong')return ['omens',3];
  if(id==='xingtian')return ['tutelary',3];
  if(id==='niu_mowang'||id==='boss_niumowang')return ['zenith-sky',2];
  const element=DEITIES[id]?.element;
  return ['realms',element==='thunder'?0:element==='water'?1:element==='fire'?3:2];
}

export type PaintingSheet = ReturnType<typeof realmFor>[0];

// Only sheets with exclusive performers belong here. Cards, relics and
// formation effects can call for the remaining sheets regardless of the cast.
export const castSheets = {
  genesis: ['pangu'],
  zenith: ['hongjun','luohou'],
  celestials: ['xifang','donghuang','yuhuang','kunpeng','guanyin'],
  votives: ['xifang','donghuang','yuhuang','kunpeng'],
  hunters: ['yang_jian','niu_mowang','zhao_gongming','shen_gongbao'],
  axes: ['pangu','xingtian'],
  dawn: ['hou_yi'],
  tempest: ['tieshan','leizhenzi','kunpeng'],
  edicts: ['yuanshi','luohou','boss_luohou','enemy_chaos_fiend'],
  pillars: ['sun_wukong','boss_niumowang'],
  glaives: ['nezha','yang_jian','boss_aobing','enemy_yaksha'],
  arsenal: ['enemy_fire_demon','enemy_sky_guard','enemy_thunder_warden','tang_sanzang'],
} satisfies Partial<Record<BattleSheet | typeof armourySheets[number] | 'votives', string[]>>;
export type CastSheet = PaintingSheet | keyof typeof castSheets;
const names = Object.keys(castSheets) as (keyof typeof castSheets)[];

/** A battle can change speed and enable cut-ins at any time. Select the
 * paintings for both sides independently of the current playback mode. */
export function battlePaintings(save: Pick<SaveSlotData, 'formation' | 'roster'>,
                                stage: Pick<StageDef, 'enemies'>): CastSheet[] {
  const sheets = new Set<CastSheet>();
  const add=(id: string, awakened=false)=>{
    sheets.add(realmFor(id,awakened)[0]);
    for (const sheet of names) if (castSheets[sheet].includes(id)) sheets.add(sheet);
  };
  for (const id of save.formation.slice(0,MAX_HEROES)) {
    if (id && DEITIES[id]?.playable) add(id, save.roster[id]?.awakened === true);
  }
  for (const {deityId,isBoss} of stage.enemies) {
    // Enemy copies use their base form even when the player owns an awakened copy.
    add(DEITIES[deityId]?.id ?? 'enemy_yaksha');
    // The generic boss phase uses a staff even for a promoted regular enemy.
    if (isBoss && !['boss_luohou','boss_aobing','boss_wenzhong','boss_lijing'].includes(deityId))
      sheets.add('pillars');
  }
  return [...sheets];
}
