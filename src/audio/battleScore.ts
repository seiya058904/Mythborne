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
  tieshan: ['silk','gliss','gale','air','wave'],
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
  yang_jian: ['silk','blade',null,'hound','crack'],
  hong_haier: ['staff','fire',null,'air','fire'],
  tang_sanzang: ['silk','bowl',null,'air','bowl'],
  ao_bing: ['glass','chime',null,null,'bowl'],
  zhao_gongming: ['chime','silk',null,'snap','staff'],
  jiang_ziya: ['chime','air',null,'silk','bowl'],
  boss_luohou: ['blade','void',null,'air','slam'],
};
const basic:Partial<Record<CastId, Timbre>> = {
  hou_yi:'snap', fuxi:'qin', tongtian:'blade', wen_zhong:'snap',
  pangu:'air', sun_wukong:'air', guanyin:'gliss', nezha:'silk',
  leizhenzi:'snap', yuanshi:'chime', tang_sanzang:'bowl',
};
const beats: Record<Beat, number> = {portrait:0,inscription:1,lift:2,release:3,contact:4};
const dynamics = [.39,.323,.397,.418,.556];

export type ScoreTrack = Pick<SkillTrack, 'cast'|'index'|'last'|'launchAt'|'windupAt'|'contactAt'|'awakened'>;

export function partAt(beat:Beat, track:ScoreTrack, speed:number) {
  if (speed===3) return;
  const {index,last,cast,awakened} = track;
  const id = cast.deityId as CastId, part=beats[beat];
  const card = cast.skillKind==='exclusive';
  const quiet = cast.skillKind==='basic';
  const line = card && cards[id] || scores[id];
  if (!line) return;
  const release=beat==='release', hit=beat==='contact';
  let clip:Voice|undefined = quiet ? release && index===0 ? basic[id] : null : line[part];
  if (!quiet) {
    if (card && beat==='lift') return;
    if (cast.bossPhase===2 && id==='boss_luohou') {
      if (beat==='inscription') clip='dragon';
      if (hit && last) clip='thunder';
    }
    if (release && index && id==='yang_jian' && card) clip='air';
    if (hit && !last) {
      // A fissure advances through a row. Do not retrigger the earthquake.
      clip= id==='sun_wukong' ? index%2 ? 'crack' : 'staff' :
        id==='hou_yi' ? 'crack' : id==='nezha' ? index%2 ? 'silk' : 'snap' :
        id==='tongtian' ? (['blade','silk','blade','snap'] as const)[index%4] :
        id==='yang_jian' ? 'blade' : id==='boss_luohou' ? (index%2?'air':'slam') :
        id==='fuxi' ? 'qin' : id==='xingtian' || id==='pangu' ? (['stone','crack','crush'] as const)[index%3] :
        id==='leizhenzi' || id==='wen_zhong' || id==='boss_wenzhong' || id==='yuanshi' ?
          index%3===0?'bolt':index%3===1?'arc':null : null;
    }
  }
  if (!clip) return;
  const rhythm = (release || hit) && !last;
  const deep = id==='pangu' || id.startsWith('boss_') || id==='niu_mowang';
  const harmonic = clip==='qin'||clip==='bowl'||clip==='chime'||clip==='gliss';
  const rate = clip==='gale'?.655 : id==='tongtian' && hit ? [.82,1.13,1.27,1.42][index%4] :
    clip==='hound'?.774:harmonic ? (rhythm ? [1,1.125,1.25,1.5][index%4] : 1) :
    quiet ? 1.18 : rhythm ? 1.06+Math.min(4,index)*.079 :
    (deep?.84:1)*(awakened && hit?.91:1)*(card?1.12:1)*(speed===2?1.06:1);
  const amp = quiet ? .193 : dynamics[part]*(clip==='gale'?.612:1)*(rhythm?.64:1)*(card?.76:1)*(speed===2?.82:1);
  const delay = beat==='lift' ? track.launchAt-track.windupAt :
    release ? track.contactAt-track.launchAt : 0;
  const len = quiet ? .21 : rhythm ? .278 : hit ? 1.06 : release ? delay+.1 :
    beat==='lift' ? delay+.12 : beat==='portrait' ? 1.16 : .83;
  const duration=quiet ? len : Math.max(.11,len*(card && !release?.77:1)/(speed===2?1.55:1));
  return {clip,rate,amp,duration, rise:clip==='inhale'?delay/speed:0};
}

/** A rising breath should *finish* at release, even at double speed.
 * Trim from the head of the recording, not the crest of the swell. */
export function phrase(clip:Timbre, rate:number, duration:number, rise=0) {
  const [start,length] = clips[clip];
  const pitch = Math.min(1.5,Math.max(.65,rate));
  const seconds = Math.min(length/pitch, rise || duration);
  return {pitch,seconds,start:rise ? start+length-seconds*pitch : start};
}
