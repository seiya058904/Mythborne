import clips from './legendCues.json';
import type { SkillTrack } from '../render/battleMotion';
import type { incarnationOrder, retinueOrder } from '../render/battleVision';

export type Timbre = keyof typeof clips;
export type Beat = 'portrait' | 'inscription' | 'lift' | 'release' | 'contact';
type Voice = Timbre | null;
type Line = [portrait: Voice, inscription: Voice, lift: Voice, release: Voice, contact: Voice];
type CastId = (typeof incarnationOrder)[number] | (typeof retinueOrder)[number];

// An empty part leaves room for the live weapon foley or instrument in the mixer.
// The accent is played on the real last contact, including a shortened combo.
const scores = {
  sun_wukong: ['drum','staff','inhale','air','slam'],
  nezha: ['fire','silk','chime','silk','fire'],
  xifang: ['bowl','chime','silk','gliss','qin'],
  donghuang: ['drum','stone','inhale','fire','bowl'],
  yuhuang: ['dragon','chime','qin','air','thunder'],
  kunpeng: ['wave','gale','inhale','air','crack'],
  hongjun: ['chime','bowl','qin','gliss','bowl'],
  luohou: ['void','drum','inhale','crack','quake'],
  pangu: ['drum','stone','inhale','air','quake'],
  nuwa: ['qin','gliss','bowl','chime','gliss'],
  yang_jian: ['blade','gliss','inhale','blade','clap'],
  tongtian: ['qin','blade','blade','glass','slam'],
  hou_yi: ['eagle','snap','inhale','snap','fire'],
  fuxi: ['qin','chime','qin','qin','bowl'],
  laojun: ['bowl','silk','qin','air','chime'],
  yuanshi: ['bowl','thunder','silk','arc','clap'],
  xingtian: ['staff','drum','tiger','blade','slam'],
  baize: ['gliss','qin','bowl','silk','glass'],
  yunxiao: ['wave','bowl','inhale','glass','wave'],
  hong_haier: ['fire','chime','air','fire','slam'],
  tieshan: ['silk','gliss','gale','air','gale'],
  zhao_gongming: ['tiger','chime','gliss','snap','glass'],
  guanyin: ['bowl','dew','silk','chime','gliss'],
  niu_mowang: ['tiger','staff','drum','air','crush'],
  wen_zhong: ['dragon','snap','plasma','thunder','bolt'],
  tang_sanzang: ['chime','bowl','qin','silk','bowl'],
  ao_bing: ['dragon','glass','chime','blade','ice'],
  jiang_ziya: ['silk','bowl','chime','silk','drum'],
  leizhenzi: ['eagle','thunder','plasma','snap','clap'],
  shen_gongbao: ['tiger','void','inhale','glass','bowl'],
  zhu_bajie: ['staff','wave','bowl','blade','crack'],
  sha_wujing: ['drum','bowl','glass','wave','chime'],
  boss_aobing: ['dragon','thunder','inhale','wave','ice'],
  boss_niumowang: ['tiger','drum','fire','air','quake'],
  boss_lijing: ['bowl','drum','chime','inhale','staff'],
  boss_wenzhong: ['drum','dragon','snap','arc','thunder'],
  boss_luohou: ['void','bowl','inhale','fire','drum'],
  enemy_yaksha: ['air','staff','inhale','blade','crack'],
  enemy_fire_demon: ['fire','drum','air','blade','fire'],
  enemy_sky_guard: ['drum','blade','staff','air','staff'],
  enemy_fox_spirit: ['qin','silk','chime','gliss','qin'],
  enemy_thunder_warden: ['snap','arc','inhale','snap','bolt'],
  enemy_chaos_fiend: ['void','air','silk','fire','slam'],
} satisfies Record<CastId, Line>;

// Card techniques have a shorter rise and a different physical source from rage.
const cards: Partial<Record<CastId, Line>> = {
  sun_wukong: ['air','silk',null,'air','staff'],
  nezha: ['silk','fire',null,'blade','fire'],
  xifang: ['chime','silk',null,'qin','dew'],
  donghuang: ['fire','drum',null,'air','crush'],
  yuhuang: ['qin','snap',null,'chime','bolt'],
  kunpeng: ['gale','wave',null,'blade','ice'],
  hongjun: ['qin','silk',null,'gliss','chime'],
  luohou: ['crush','void',null,'blade','slam'],
  pangu: ['stone','air',null,'blade','slam'],
  nuwa: ['dew','qin',null,'silk','bowl'],
  yang_jian: ['silk','blade',null,'hound','crack'],
  tongtian: ['blade','snap',null,'air','glass'],
  hou_yi: ['silk','snap',null,'snap','crack'],
  fuxi: ['gliss','qin',null,'chime','qin'],
  laojun: ['bowl','chime',null,'gliss','dew'],
  yuanshi: ['arc','silk',null,'air','bolt'],
  xingtian: ['staff','air',null,'blade','crack'],
  baize: ['qin','silk',null,'dew','gliss'],
  yunxiao: ['dew','glass',null,'wave','bowl'],
  hong_haier: ['staff','fire',null,'air','fire'],
  tieshan: ['air','silk',null,'gale','snap'],
  guanyin: ['chime','qin',null,'silk','dew'],
  niu_mowang: ['drum','staff',null,'air','stone'],
  wen_zhong: ['arc','snap',null,'blade','clap'],
  tang_sanzang: ['silk','bowl',null,'air','bowl'],
  ao_bing: ['glass','chime',null,'wave','bowl'],
  zhao_gongming: ['chime','silk',null,'snap','staff'],
  jiang_ziya: ['chime','air',null,'silk','bowl'],
  leizhenzi: ['air','arc',null,'snap','bolt'],
  shen_gongbao: ['void','glass',null,'silk','wave'],
  zhu_bajie: ['staff','air',null,'blade','bowl'],
  sha_wujing: ['wave','dew',null,'air','bowl'],
  boss_luohou: ['blade','void',null,'air','slam'],
};
const basic:Partial<Record<CastId, Timbre>> = {
  hou_yi:'snap', fuxi:'qin', tongtian:'blade', wen_zhong:'snap',
  xifang:'silk', donghuang:'fire', yuhuang:'bolt', kunpeng:'gale',
  hongjun:'qin', luohou:'blade',
  pangu:'air', sun_wukong:'air', guanyin:'gliss', nezha:'silk',
  leizhenzi:'snap', yuanshi:'chime', tang_sanzang:'bowl',
  yang_jian:'blade', xingtian:'blade', zhu_bajie:'silk', ao_bing:'ice',
  niu_mowang:'air', tieshan:'silk', yunxiao:'dew', nuwa:'qin',
  baize:'gliss', laojun:'bowl', hong_haier:'fire', shen_gongbao:'void',
  zhao_gongming:'chime', jiang_ziya:'snap', sha_wujing:'air',
};
const beats: Record<Beat, number> = {portrait:0,inscription:1,lift:2,release:3,contact:4};
const dynamics = [.39,.323,.397,.418,.556];

export type ScoreTrack = Pick<SkillTrack, 'cast'|'index'|'last'|'launchAt'|'windupAt'|'contactAt'|'awakened'>
  & Partial<Pick<SkillTrack, 'targetUid'|'waveOrder'>>;

export function partAt(beat:Beat, track:ScoreTrack, speed:number) {
  if (speed===3) return;
  const {index,last,cast,awakened} = track;
  const id = cast.deityId as CastId, part=beats[beat];
  const card = cast.skillKind==='exclusive';
  const quiet = cast.skillKind==='basic';
  const line = card && cards[id] || scores[id];
  if (!line) return;
  const release=beat==='release', hit=beat==='contact';
  const sundering = hit && !quiet && id==='pangu';
  let clip:Voice|undefined = quiet ? release && index===0 ? basic[id] : null : line[part];
  if (!quiet) {
    if (card && beat==='lift') return;
    if (cast.bossPhase===2 && id==='boss_luohou') {
      if (beat==='inscription') clip='dragon';
      if (hit && last) clip='thunder';
    }
    if (release && index && id==='yang_jian' && card) clip='air';
    if (hit && !last) {
      // Short per-hit details leave the long decay to the actual last stroke.
      clip= id==='hongjun' ? (index%2?'qin':'chime') :
        id==='luohou' ? (card?'blade':index%2?'fire':'crush') :
        id==='sun_wukong' ? index%2 ? 'crack' : 'staff' :
        id==='hou_yi' ? 'crack' : id==='nezha' ? index%2 ? 'silk' : 'snap' :
        id==='tongtian' ? (['blade','silk','blade','snap'] as const)[index%4] :
        id==='yang_jian' ? 'blade' : id==='boss_luohou' ? (index%2?'air':'slam') :
        id==='fuxi' ? 'qin' : id==='xingtian' ? (['stone','crack','crush'] as const)[index%3] :
        id==='leizhenzi' || id==='wen_zhong' || id==='boss_wenzhong' || id==='yuanshi' ?
          index%3===0?'bolt':index%3===1?'arc':null : null;
    }
    // The axe lands only once. Other victims are touched by the same fault.
    if (sundering) clip = !index ? line[part] : last ? 'crush' : (['crack','stone','crush'] as const)[(index-1)%3];
  }
  if (!clip) return;
  const rhythm = (release || hit) && !last && !(sundering && index===0);
  const deep = id==='luohou' || id==='pangu' || id.startsWith('boss_') || id==='niu_mowang';
  const harmonic = clip==='qin'||clip==='bowl'||clip==='chime'||clip==='gliss';
  const rate = id==='hongjun' && hit ? ([.75,.84,1,1.125,1.26,1.48][index%6]) :
    id==='luohou' && hit ? (last?.74:1.23-.084*(index%6)) : clip==='gale'?.655 : id==='tongtian' && hit ? [.82,1.13,1.27,1.42][index%4] :
    clip==='hound'?.774:harmonic ? (rhythm ? [1,1.125,1.25,1.5][index%4] : 1) :
    quiet ? (deep || id==='xingtian' ? .84 : 1.18) : rhythm ? 1.06+Math.min(4,index)*.079 :
    (deep?.84:1)*(awakened && hit?.91:1)*(card?1.12:1)*(speed===2?1.06:1);
  const weight = sundering && index ? (last ? .57 : .49) : rhythm ? .64 : 1;
  const amp = quiet ? .193 : dynamics[part]*(clip==='gale'?.75:1)*weight*(card?.76:1)*(speed===2?.82:1);
  const delay = beat==='lift' ? track.launchAt-track.windupAt :
    release ? track.contactAt-track.launchAt : 0;
  // One low rush in the downswing, landing just before the contact frame.
  if (release && id==='pangu' && cast.skillKind==='ultimate') {
    const flight=delay/speed;
    return {clip,rate:.67,amp:amp*1.29,duration:flight*.69,lead:flight*.29,rise:0};
  }
  const len = quiet ? .21 : rhythm ? .278 : hit ? 1.06 : release ? delay+.1 :
    beat==='lift' ? delay+.12 : beat==='portrait' ? 1.16 : .83;
  const duration=quiet ? len : Math.max(.11,len*(card && !release?.77:1)/(speed===2?1.55:1));
  return {clip,rate,amp,duration, rise:clip==='inhale'?delay/speed:0};
}

// Move only the contact transient forward. The same take can keep its lead-in
// for a portrait or an extended charge.
const attackCuts: Partial<Record<Timbre, number>> = {
  wave:.169, gale:.115, glass:.148, silk:.066, crush:.052, snap:.042,
  crack:.024, staff:.015, ice:.019, clap:.014, bolt:.013, blade:.019,
  chime:.023, bowl:.015, qin:.008, dew:.015, fire:.016, air:.024,
  quake:.016, thunder:.016, arc:.017, void:.029,
};

/** A rising breath should *finish* at release, even at double speed.
 * Trim from the head of the recording, not the crest of the swell. */
export function phrase(clip:Timbre, rate:number, duration:number, rise=0, accent=false) {
  const [start,length] = clips[clip];
  const pitch = Math.min(1.5,Math.max(.65,rate));
  const trim = accent && !rise ? attackCuts[clip] ?? 0 : 0;
  const seconds = Math.min((length-trim)/pitch, rise || duration);
  return {pitch,seconds,start:rise ? start+length-seconds*pitch : start+trim};
}
