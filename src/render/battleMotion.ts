import type { BattleEvent } from '../types';
import { DEITIES } from '../data/deities';
import { changeText } from './battleReadout';

export type Cast = Extract<BattleEvent, { type: 'cast' }>;
export type Damage = Extract<BattleEvent, { type: 'damage' }>;
type Status = Extract<BattleEvent, { type: 'status' }>;
export type Point = { x: number; y: number };
export interface ArenaShape {
  split: boolean;
  width: number;
  height: number;
  unitW: number;
  unitH: number;
  top?: number;
  pitch: number;
  coordinates(team: 'player' | 'enemy', slot: number): Point;
}
export interface ArenaProjection {
  point(x: number, y: number, destination?: Point): Point;
  scale: number;
  switched: boolean;
}

/** The front rank is on different sides of slot 0 for the two teams.
 * Anchor a shared status in the empty band, away from either HP track. */
export function formationCaption(field: ArenaShape, team: 'player' | 'enemy', clearWeapon = false): Point {
  const a = field.coordinates(team, 1), b = field.coordinates(team, 4);
  // A spear sweep already occupies the normal gap with the running totals.
  // Use the sky above the formation, or the centre seam in portrait.
  const seam = team === 'enemy' ? Math.max(a.y,b.y) + field.unitH * .71 + 5
    : Math.min(a.y,b.y) - field.unitH * .71 - 5;
  const sky = Math.max((field.top ?? 44) + 14, Math.min(a.y,b.y) - field.unitH * .62 - 9);
  return {
    x: (a.x + b.x) / 2,
    y: clearWeapon ? field.split ? sky : seam : (a.y + b.y) / 2 + field.unitH * .02 + 1,
  };
}
export const motionScale = (w: number, h: number) => Math.max(0.55, Math.min(1.23, w / 570, h / 705));
export type RGB = [number, number, number];
export type Delivery = 'sweep' | 'thrust' | 'cleave' | 'avatar' | 'trinity' | 'silk' | 'arrow' | 'blade' | 'orb'
  | 'fire' | 'water' | 'bolt' | 'wind' | 'seal' | 'ward' | 'heal' | 'hound' | 'eye' | 'void'
  | 'tower' | 'music' | 'mirror' | 'shield';
export interface Technique {
  delivery: Delivery;
  prop: string;
  color: RGB;
  motif: string;
}

const GOLD: RGB = [1, 0.73, 0.21];
const SCARLET: RGB = [1, 0.32, 0.19];
const JADE: RGB = [0.32, 0.94, 0.68];
const AZURE: RGB = [0.29, 0.8, 1];
const VIOLET: RGB = [0.74, 0.5, 1];
const ICE: RGB = [0.61, 0.77, 1];
const AMBER: RGB = [1, 0.55, 0.25];
const INDIGO: RGB = [0.42, 0.44, 1];

/** Skill identifiers are shared by unrelated deities. Choose by the performer first. */
export function techniqueFor(cast: Cast): Technique {
  const strong = cast.skillKind !== 'basic';
  const ex = cast.skillKind === 'exclusive';
  const mode = (delivery: Delivery, prop: string, color: RGB, motif: string): Technique =>
    ({ delivery, prop: 'prop_' + prop, color, motif });
  switch (cast.deityId) {
    case 'sun_wukong': return mode(strong ? 'avatar' : 'sweep', 'jingu_bang', GOLD, ex ? 'mirrors' : 'cudgel');
    case 'nezha': return cast.vfx === 'nezha_silk' ? mode('silk', 'huntian_silk', SCARLET, 'silk') :
      mode(ex ? 'trinity' : 'thrust', 'fire_spear', SCARLET, 'windfire');
    case 'yang_jian': return mode(ex ? 'hound' : strong ? 'eye' : 'sweep', ex ? 'xiaotian_hound' : strong ? 'third_eye' : 'tri_glaive', ICE, ex ? 'hound' : 'eye');
    case 'xifang': return mode(strong?'seal':'orb','samadhi_lotus',GOLD,'pureland');
    case 'donghuang': return mode(strong?'fire':'orb','universe_ring',AMBER,'solar');
    case 'yuhuang': return mode(strong?'bolt':'orb','jade_ruyi',JADE,'throne');
    case 'kunpeng': return mode(strong?'wind':'water','wind_thunder_wing',AZURE,'soaring');
    case 'hongjun': return mode(strong?'seal':'orb', 'celestial_book', JADE, ex?'disc':'tao');
    case 'luohou': return mode(strong&&!ex?'void':'thrust', strong&&!ex?'chaos_lotus':'godslayer', VIOLET, ex?'spear':'eclipse');
    case 'pangu': return mode('cleave', 'pangu_axe', GOLD, 'genesis');
    case 'xingtian': return mode('cleave', 'xingtian_axe', SCARLET, 'bronze');
    case 'hou_yi': return mode('arrow', 'sun_arrow', GOLD, ex ? 'pierce' : 'sun');
    case 'ao_bing': return mode(ex ? 'ward' : 'thrust', 'dragon_lance', AZURE, ex ? 'scales' : strong ? 'torrent' : 'frost');
    case 'niu_mowang': return mode(ex ? 'thrust' : 'sweep', 'iron_staff', AMBER, ex ? 'stampede' : 'avalanche');
    case 'zhu_bajie': return mode('sweep', 'bajie_rake', AMBER, 'river');

    case 'tongtian': return mode('blade', strong ? 'sword_zhuxian' : 'sword_qingping', VIOLET, ex ? 'blades' : 'swords');
    case 'yuanshi': return mode('bolt', strong ? 'pangu_banner' : 'jade_ruyi', ICE, ex ? 'edict' : strong ? 'heaven' : 'ruyi');
    case 'wen_zhong': return mode('bolt', 'thunder_whip', ICE, ex ? 'twin_drakes' : strong ? 'thunder_court' : 'whiplash');
    case 'hong_haier': return ex ? mode('fire', 'fire_chariot', SCARLET, 'convoy') :
      mode('fire', 'samadhi_lotus', SCARLET, 'samadhi');
    case 'tieshan': return mode('wind', 'banana_fan', JADE, 'fan');
    case 'yunxiao': return mode('water', 'golden_dipper', AZURE, 'dipper');
    case 'leizhenzi': return mode('bolt', 'wind_thunder_wing', ICE, 'wings');
    case 'shen_gongbao': return mode('water', 'sea_pearl_orb', INDIGO, 'curse');

    case 'nuwa': return mode('heal', 'five_stones', JADE, 'stones');
    case 'laojun': return mode(strong ? 'heal' : 'mirror', 'taiji_scroll', GOLD, 'taiji');
    case 'fuxi': return mode('music', 'fuxi_guqin', ICE, 'strings');
    case 'zhao_gongming': return ex ? mode('orb', 'dragon_rope', GOLD, 'lasso') :
      mode(strong ? 'orb' : 'sweep', strong ? 'sea_pearl_orb' : 'thunder_whip', AZURE, 'pearls');
    case 'guanyin': return mode('heal', 'willow_dew', AZURE, 'dew');
    case 'jiang_ziya': return ex ? mode('ward', 'apricot_banner', GOLD, 'apricot') :
      mode(strong ? 'ward' : 'sweep', strong ? 'talisman_seal' : 'thunder_whip', GOLD, 'decree');
    case 'tang_sanzang': return ex ? mode('seal', 'golden_bowl', GOLD, 'binding') :
      mode('heal', strong ? 'khakkhara' : 'golden_bowl', GOLD, strong ? 'sutra' : 'bowl');
    case 'sha_wujing': return mode(strong ? 'ward' : 'sweep', strong ? 'sea_pearl_orb' : 'moon_spade', AZURE, 'prayer');
    case 'baize': return mode('mirror', strong ? 'celestial_book' : 'talisman_seal', JADE, 'insight');

    case 'boss_aobing': return mode(strong ? 'water' : 'sweep', 'tri_glaive', AZURE, 'tide');
    case 'boss_niumowang': return mode('sweep', 'iron_staff', SCARLET, 'bull');
    case 'boss_lijing': return mode(strong ? 'tower' : 'sweep', strong ? 'pagoda_tower' : 'sword_juexian', GOLD, 'tower');
    case 'boss_wenzhong': return mode('bolt', 'thunder_whip', VIOLET, 'whips');
    case 'boss_luohou': return mode('void', ex ? 'godslayer' : 'chaos_lotus', VIOLET, 'lotus');
    case 'enemy_yaksha': return mode('thrust', 'tri_glaive', AZURE, 'fork');
    case 'enemy_fire_demon': return mode('sweep', 'sword_zhuxian', SCARLET, 'ember');
    case 'enemy_sky_guard': return mode(ex ? 'ward' : 'shield', 'xingtian_shield', GOLD, 'brace');
    case 'enemy_fox_spirit': return mode('heal', 'stone_jade', JADE, 'fox');
    case 'enemy_thunder_warden': return mode('bolt', 'vajra', ICE, 'thunder');
    case 'enemy_chaos_fiend': return mode('void', 'stone_violet', INDIGO, 'abyss');
    default: {
      const def = DEITIES[cast.deityId];
      const spell = def?.path !== 'martial';
      const skill = ex ? def?.exclusive.skill : strong ? def?.ultimate : def?.basic;
      const supportive = skill?.power === 0;
      const prop = cast.propId?.replace(/^prop_/, '') ?? (spell ? 'sea_pearl_orb' : 'sword_zhuxian');
      return mode(supportive ? (skill?.healRatio ? 'heal' : 'ward') : spell ? 'orb' : 'sweep', prop,
        supportive ? JADE : spell ? VIOLET : GOLD, cast.vfx);
    }
  }
}

export const clamp = (v: number) => Math.max(0, Math.min(1, v));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (t: number) => { const k = clamp(t); return k * k * (3 - 2 * k); };
export const lerpPoint = (a: Point, b: Point, k: number): Point => ({ x: mix(a.x, b.x, k), y: mix(a.y, b.y, k) });

export interface ActorPose extends Point {
  roll: number;
  tiltX: number;
  tiltY: number;
  lift: number;
  pulse: number;
}

export interface MotionFrame {
  action: SkillTrack;
  actor: ActorPose;
  target: Point;
  sweepTarget: Point;
  home: Point;
  chargeY: number;
  receivers: Point[];
  relaySites?: ReadonlyMap<string, { baseX: number; baseY: number }>;
  // Distinct clocks for anticipation, the current strike, and the final recovery.
  windup: number;
  launch: number;
  travel: number;
  recover: number;
  fade: number;
  width: number;
  height: number;
  arena?: ArenaShape;
  scale: number;
  side: number;
  hand: number;
  reduced: boolean;
}

// These summons open on the midline for more than one beat. On a stacked
// board the front-centre caster can lean back into the gap between rows
// while keeping the painted instrument at full scale.
const aboveCaster = new Set([
  'disc','tao','eclipse','solar','throne','curse','wings','edict','thunder_court','twin_drakes','river','blades',
]);
const altarCards = new Set(['dew','taiji','scales','apricot']);

/**
 * Interleaved counters, backlash, deaths and phase changes stay in engine order.
 * Only direct hits own weapon strokes. No target is inferred from the settled board.
 */
function directHits(cast: Cast, queue: readonly BattleEvent[], readoutTargets: Set<string>): Damage[] {
  const hits: Damage[] = [];
  for (const ev of queue) {
    if (ev.type === 'cast' || ev.type === 'battle_end' || ev.type === 'round_start' || ev.type === 'action_cancelled') break;
    if (ev.type !== 'damage' || ev.sourceUid !== cast.casterUid || ev.isCounter) continue;
    // Splash occupies a second card's lane even when the weapon only
    // visits one target. Periodic damage has its own presentation clock.
    if (!ev.isDot || ev.bonusLabel) readoutTargets.add(ev.targetUid);
    if (!ev.isDot && !ev.isReaction) hits.push(ev);
  }
  return hits;
}

/** Summaries appear at the last event in the group. A partial cleanse, a
 * repeated effect and a resisted debuff all need their own recipient label. */
function summarize(groups: Map<string, Status[]>, count: number, summary: Map<Status, number>): void {
  for (const group of groups.values()) {
    if (group.length !== count || new Set(group.map(ev => ev.targetUid)).size !== count) continue;
    group.forEach((ev, i) => summary.set(ev, i === group.length - 1 ? group.length : 0));
  }
}

function appendStatus(groups: Map<string, Status[]>, ev: Status): void {
  // The number on each recipient's card keeps the precise level. A single
  // granting of creation can cross several thresholds in one group.
  const key = ev.kind + ':' + ev.applied + ':' + (ev.label.startsWith('造化·')?'造化':changeText(ev));
  const row = groups.get(key);
  if (row) row.push(ev);
  else groups.set(key, [ev]);
}

// An attribute change can fan beyond the original target row, or refresh
// twice on its first recipient. Summarise only equal effective strengths on
// the same side, when the last application actually arrives. Hard control,
// stacks and cleanses retain individual captions.
function summarizeAttributes(queue:readonly BattleEvent[], summary:Map<Status,number>) {
  const sets=new Map<string,Status[]>();
  for(const e of queue) {
    if(['cast','round_start','action_cancelled','battle_end'].includes(e.type))break;
    if(e.type!=='status'||!e.applied||!e.label||!e.statusesAfter)continue;
    if(!['atk_up','def_up','crit_up','spd_up','atk_down','def_down','spd_down','weak_spot','reserve'].includes(e.kind))continue;
    const state=e.statusesAfter.find(effect=>effect.kind===e.kind);
    if(!state)continue;
    const id=[e.targetUid.slice(0,2),state.sourceId,e.kind,changeText(e),state.value].join('/');
    if(!sets.has(id))sets.set(id,[]);
    sets.get(id)!.push(e);
  }
  for(const row of sets.values()){
    const count=new Set(row.map(e=>e.targetUid)).size;
    if(count<2)continue;
    for(const e of row)summary.set(e,0);
    summary.set(row[row.length-1],count);
  }
}

/** The same secondary effect across a whole row is legible once. Keep
 * action-denying effects such as a stun or seal over each card. */
export function summarizeHarm(queue: readonly BattleEvent[], targets: Set<string>, summary: Map<Status, number>): void {
  const groups = new Map<string, Status[]>();
  for (const ev of queue) {
    if (ev.type === 'cast' || ev.type === 'round_start' || ev.type === 'action_cancelled' || ev.type === 'battle_end') break;
    if (ev.type !== 'status' || !ev.applied || !ev.label || !targets.has(ev.targetUid)) continue;
    if (['shock', 'burn', 'wet', 'atk_down', 'def_down', 'spd_down'].includes(ev.kind)) appendStatus(groups, ev);
  }
  summarize(groups, targets.size, summary);
}

export function summarizeSupport(recipients: readonly string[], queue: readonly BattleEvent[], start: number,
  summary: Map<Status, number>): Set<BattleEvent> | undefined {
  const pending = new Set<BattleEvent>();
  const affected = new Set<string>();
  const groups = new Map<string, Status[]>();
  for (let i = start; i < queue.length; i++) {
    const ev = queue[i];
    // A damaging cast can finish with a ward or boon for the caster's team.
    // Never let that group swallow an enemy's debuff or the next action.
    if (ev.type === 'death' || ev.type === 'element_reaction') continue;
    if (!['heal', 'shield', 'status', 'rage', 'card_sealed'].includes(ev.type)) break;
    if (ev.type === 'rage' && ev.delta === -100) break;
    pending.add(ev);
    if (ev.type !== 'heal' && ev.type !== 'shield' && ev.type !== 'status') continue;
    if (!recipients.includes(ev.targetUid)) continue;
    affected.add(ev.targetUid);
    if (ev.type !== 'status' || !ev.label) continue;
    appendStatus(groups, ev);
  }
  if (affected.size < 2) return undefined;
  summarize(groups, recipients.length, summary);
  return pending;
}

export class SkillTrack {
  readonly technique: Technique;
  private firstAim?:Point;

  // Lock the scenery to the initial sight line. Reproject it on orientation
  // changes, without freezing the actual contact or retargeting the weapon.
  scenery(aim:Point){
    return this.firstAim??={...aim};
  }
  readonly strong: boolean;
  readonly close: boolean;
  readonly support: boolean;
  readonly groupSupport: boolean;
  readonly recipientUids: readonly string[];
  /** A resurrection is emitted before the original list of living allies is healed. */
  readonly revivalTargets = new Set<string>();
  readonly revivalStatuses = new Set<Status>();
  readonly statusSummary = new Map<Status, number>();
  readonly selfBoosts = new Set<Status['kind']>();
  readonly supportEvents?: Set<BattleEvent>;
  readonly supportCues = new Set<string>();
  supportRank = 0;
  relay?: import('./battleRelay').BattleRelay;
  readonly responded = new Set<string>();
  readonly hits: Damage[];
  readonly damagedUids: Set<string>;
  readonly readoutTargets = new Set<string>();
  /** One area attack, one impact. Multi-strikes keep their authored order. */
  readonly volley: boolean;
  /** Lock one common travel clock before contact. Reflow may move a
   * card, but cannot assign it a different impact or a second hit. */
  readonly waveOrder: string[] = [];
  private readonly arrivals: number[] = [];
  private readonly onset = .054;
  private travel = 0;
  waveCenter?: string;

  /** Cards use their own hit clock. A radial shock, a thrust down a column,
   * a transverse cut and individual spells have different travel paths. */
  get route() {
    const id=this.cast.deityId;
    if(id==='kunpeng')return 'feather';
    if(id==='xifang')return 'vows';
    if(id==='donghuang')return this.cast.skillKind==='exclusive'?'sun':'bell';
    if(id==='yuhuang')return 'decree';
    if(id==='hongjun')return this.cast.skillKind==='exclusive'?'edict':'orbit';
    if(id==='luohou')return this.cast.skillKind==='exclusive'?'lances':'lotus';
    if(id==='pangu')return 'fault';
    if(id==='zhu_bajie')return 'tide';
    if(id==='ao_bing'||id==='nezha')return 'pierce';
    if(id==='niu_mowang'||id==='xingtian')return 'sweep';
    if(this.technique.delivery==='bolt')return 'bolts';
    if(id==='tieshan')return 'gust';
    if(id==='fuxi')return 'chord';
    if(id==='yunxiao')return 'drops';
    if(id==='baize')return 'seals';
    return 'shards';
  }

  planWave(slots: {id:string; x:number; y:number}[], boss?: string, caster?: Point) {
    if (!this.volley || this.waveOrder.length || !slots.length) return;
    const middle = {
      x: slots.reduce((s,p)=>s+p.x,0) / slots.length,
      y: slots.reduce((s,p)=>s+p.y,0) / slots.length,
    };
    const distance = (p:Point,q:Point) => Math.hypot(p.x-q.x,p.y-q.y);
    const route=this.route;
    if (route!=='fault' && route!=='tide' && route!=='bolts') {
      const ordered=slots.slice();
      const leftToRight=(p:Point,q:Point)=>p.x-q.x || p.y-q.y;
      if((route==='pierce'||(this.cast.deityId==='niu_mowang'&&this.cast.skillKind==='exclusive')) && caster)ordered.sort((p,q)=>distance(p,caster)-distance(q,caster));
      else if(route==='bell') {
        ordered.sort((p,q)=>distance(p,middle)-distance(q,middle)||p.y-q.y);
      } else if(route==='lotus'||route==='orbit'||route==='vows') {
        const angle=(p:Point)=>Math.atan2(p.x-middle.x,middle.y-p.y);
        const direction=route==='lotus'?-1:1;
        ordered.sort((p,q)=>direction*(angle(p)-angle(q))||distance(p,middle)-distance(q,middle));
      } else if(route==='chord'||route==='seals'||route==='drops'||route==='edict'||route==='lances'||route==='feather'||route==='decree'){
        // Read one rank at a time. The next phrase turns at the edge.
        ordered.sort((p,q)=>Math.abs(p.y-q.y)>1 ? p.y-q.y :
          p.y<middle.y?p.x-q.x:q.x-p.x);
      } else ordered.sort(leftToRight);
      const gap=route==='sun'?.242:route==='bell'?.153:route==='decree'?.192:route==='vows'?.171:route==='feather'?.182:route==='lances'?.31:route==='orbit'?.208:route==='lotus'?.193:route==='edict'?.177:route==='pierce'?.487:route==='sweep'?.286:route==='gust'?.14:route==='chord'?.162:.136;
      for(const [i,p] of ordered.entries()){
        this.waveOrder.push(p.id);
        this.arrivals.push(this.onset+gap*i);
      }
      this.waveCenter=this.waveOrder[0];
      return;
    }
    const nearest = slots.reduce((best,p)=>distance(p,middle)<distance(best,middle)?p:best);
    // Strike an actual recipient. Never invent a damage target merely
    // because a boss is on the board.
    const center = slots.find(p=>p.id===boss) ?? nearest;
    this.waveCenter = center.id;
    const rings = slots.map(p=>({id:p.id,d:distance(p,center)})).sort((a,b)=>a.d-b.d);
    const farthest = Math.max(1, rings.at(-1)!.d);
    this.travel = Math.min(1.14, .56 + .096 * (slots.length-1));
    for (const p of rings) {
      this.waveOrder.push(p.id);
      this.arrivals.push(this.onset + this.travel * (p.d / farthest)**1.28);
    }
  }
  /** Inverse of the travel clock. A fast initial impulse loses speed as
   * its circumference grows. Two cards at the same radius share a beat. */
  waveRadius(age:number) {
    return (Math.max(0,age-this.onset) / Math.max(.001,this.travel))**(1/1.28);
  }
  /** Render a target's receipts in engine order when its number opens.
   * The game state and the original event stream stay untouched. */
  readonly pendingPlates = new Map<string, BattleEvent[]>();
  waveAt(rank: number) { return this.arrivals[rank] ?? this.onset; }
  /** A swing can reach its destination without striking the card. Single
   * strokes have independent outcomes, while a wave may contain two bolts
   * for one recipient. Never infer a hit from the card's current HP. */
  strikesUnit(rank?: number): boolean {
    if (!this.volley) {
      const hit = this.hits[this.index];
      return !!hit && !hit.dodged && hit.amount > 0;
    }
    const uid = rank === undefined ? undefined : this.waveOrder[rank];
    for (const hit of this.hits) {
      if ((rank === undefined || uid === hit.targetUid) && !hit.dodged && hit.amount > 0) return true;
    }
    return false;
  }
  /** Keep simultaneous shock fronts physical, but let the eye follow
   * adjacent receipts. The reading beat never delays the next attack. */
  readoutDelay(rank: number) {
    let next = -.116;
    for (let i=0; i<=rank; i++) next=Math.max(this.waveAt(i),next+.116);
    return Math.min(.29,next-this.waveAt(rank));
  }
  get sweepTime() {
    // Spend more of the beat with all six plates readable together.
    return this.volley ? this.waveAt(this.damagedUids.size-1)+.32 : 0;
  }
  get readingTime() {
    return this.tail + Math.min(1, Math.sqrt(this.force / 65000)) * (this.cast.skillKind==='ultimate' ? .75 : .67);
  }
  private readonly tail: number;
  private force = 0;
  // A stronger blow leaves a longer reading beat. Only effects already on
  // screen can lengthen the hold, never future hits or the settled board.
  recordEffect(amount: number) { if (this.strong) this.force += Math.max(0,amount); }
  get recovery(): number {
    return this.readingTime + this.sweepTime;
  }
  readonly cutIn: number;
  readonly windupAt: number;
  readonly firstContact: number;
  time = 0;
  index = 0;
  launchAt: number;
  contactAt: number;
  impactPoint?: Point;
  previousPoint?: Point;
  piercedPoint?: Point;
  private previousPose?: ActorPose;
  private interruptedAt?: number;
  private resumedAt?: number;
  private side?: number;
  private hand?: number;
  started = false;
  swung = false;
  phase: 'approach' | 'between' | 'recovery' = 'approach';

  constructor(readonly cast: Cast, queue: readonly BattleEvent[], showCut: boolean, allies: readonly string[] = [],
    readonly grade = 0, readonly stars = 1, readonly awakened = false) {
    this.technique = techniqueFor(cast);
    this.strong = cast.skillKind !== 'basic';
    this.close = ['thrust', 'cleave', 'sweep', 'shield'].includes(this.technique.delivery);
    this.support = this.technique.delivery === 'ward' || this.technique.delivery === 'heal';
    this.hits = directHits(cast, queue, this.readoutTargets);
    this.damagedUids = new Set(this.hits.map(hit => hit.targetUid));
    const def = DEITIES[cast.deityId];
    const aim = cast.skillKind === 'exclusive' ? def?.exclusive.skill.target : def?.ultimate.target;
    this.volley = this.strong && this.damagedUids.size > 1 &&
      (this.hits.length === this.damagedUids.size || cast.deityId === 'leizhenzi') &&
      (aim === 'all_enemies' || aim === 'enemy_row' || aim === 'enemy_col') &&
      !['sun_wukong','tongtian','hou_yi'].includes(cast.deityId);
    if (this.damagedUids.size >= 3) summarizeHarm(queue, this.damagedUids, this.statusSummary);
    const recipients = this.support ? cast.targetUids : allies;
    if (this.support && this.strong) {
      for (let i = 0; i < queue.length; i++) {
        const ev = queue[i], before = queue[i - 1];
        if (ev.type === 'cast' || ev.type === 'battle_end' || ev.type === 'round_start' || ev.type === 'action_cancelled') break;
        if (ev.type !== 'heal' || !ev.revive || ev.sourceUid !== cast.casterUid) continue;
        this.revivalTargets.add(ev.targetUid);
        if (before?.type === 'status' && before.targetUid === ev.targetUid && before.kind === 'regen' && before.applied) {
          this.revivalStatuses.add(before);
        }
      }
    }
    if (recipients.length > 1) {
      const finalHit = this.hits.at(-1);
      const start = finalHit ? queue.indexOf(finalHit) + 1 : 0;
      this.supportEvents = summarizeSupport(recipients, queue, start, this.statusSummary);
    }
    if(this.strong)summarizeAttributes(queue,this.statusSummary);
    this.groupSupport = !!this.supportEvents;
    this.recipientUids = this.revivalTargets.size ? [...new Set([...this.revivalTargets, ...recipients])] :
      this.support || this.groupSupport ? recipients : [];
    const ultimate = cast.skillKind === 'ultimate';
    const titleHold = Math.min(.18, Math.max(0, cast.skillName.length - 6) * .036);
    this.cutIn = showCut && this.strong ? 1.91 + titleHold +
      (awakened && cast.deityId==='hongjun'?.56:awakened && cast.deityId==='kunpeng'?.26:0) : 0;
    this.windupAt = Math.max(0, this.cutIn - .23);
    const heavy = this.technique.delivery === 'cleave' || this.technique.delivery === 'avatar';
    const ritual = this.support || ['void','blade','music','eye'].includes(this.technique.delivery);
    const gather = ultimate ? ritual ? .925 : heavy ? .862 : .76 :
      this.strong ? heavy ? .514 : .461 : heavy ? .313 : this.close ? .254 : .226;
    const swing = ultimate ? heavy ? .714 : ritual ? .684 : .615 :
      this.strong ? heavy ? .528 : .479 : heavy ? .391 : this.technique.delivery === 'thrust' ? .342 : .369;
    this.launchAt = this.windupAt + gather + (ultimate && this.volley ? .21 : 0);
    this.firstContact = this.contactAt = this.launchAt + swing;
    // The scroll reserves its own time after the final receipt. Keep the
    // physical recoil here, with extra room for revivals and heavy blows.
    this.tail = this.strong ? (this.revivalTargets.size ? 1.74 : this.groupSupport ? 1.46 :
      heavy || ultimate ? 1.31 : 1.22) : this.close ? .4 : .34;
  }

  get atContact(): boolean { return this.phase === 'approach' && this.time >= this.contactAt; }
  get accentedStroke(): boolean {
    const motion = this.technique.delivery;
    return !this.index || motion === 'avatar' || motion === 'trinity' || motion === 'silk' || motion === 'arrow' || motion === 'hound';
  }
  get last(): boolean { return this.volley || this.index + 1 >= this.hits.length; }
  get done(): boolean { return this.phase === 'recovery' && this.time >= this.contactAt + this.recovery; }
  get targetUid(): string {
    return this.hits[this.index]?.targetUid ?? (this.support ? this.recipientUids[0] : undefined) ??
      this.cast.targetUids[0] ?? this.cast.casterUid;
  }

  advance(dt: number): void {
    // Always render the contact frame, even after a slow frame or a live speed switch.
    this.time = Math.min(this.phase === 'approach' ? this.contactAt : Infinity, this.time + dt);
  }

  skipCut(): void {
    if (this.time < this.windupAt) this.time = this.windupAt;
  }

  land(point: Point, actor: ActorPose): void {
    this.impactPoint = { x: point.x, y: point.y };
    this.previousPose = { ...actor };
    this.phase = this.last ? 'recovery' : 'between';
  }

  /** Contact and the previous stroke are snapshots, independent of recoil. */
  reflow(p: ArenaProjection, target?: Point, previous?: Point): void {
    for (const point of [this.impactPoint, this.previousPoint, this.previousPose, this.piercedPoint, this.firstAim]) {
      if (!point) continue;
      const center = point === this.impactPoint ? target : point === this.previousPoint ? previous : undefined;
      Object.assign(point, p.point(point.x, point.y, center));
    }
    if (p.switched) this.side = this.hand = undefined;
  }

  /** A boss transformation or guardian reveal may last longer than a whole
   * strike. Pull the attacker back while the intervening event is visible. */
  yieldToReaction(): void {
    if (this.phase === 'between') this.interruptedAt ??= this.time;
  }

  /** Begin the next stroke only after all consequences of the previous one. */
  nextStroke(next?: Point, pose?: ActorPose): void {
    this.index++;
    this.previousPoint = this.impactPoint;
    this.impactPoint = undefined;
    const repeat = this.hits[this.index].targetUid === this.hits[this.index - 1].targetUid;
    const delivery = this.technique.delivery;
    if (delivery === 'arrow' && !repeat && this.previousPoint) this.piercedPoint = { ...this.previousPoint };
    const moving = !repeat && (this.close || ['tower', 'seal'].includes(delivery));
    const distance = moving && this.previousPoint && next
      ? Math.hypot(next.x - this.previousPoint.x, next.y - this.previousPoint.y) : 0;
    const duration = delivery === 'avatar'
      ? (this.last ? 0.38 : 0.29)
      : delivery === 'trinity' ? this.last ? .295 : repeat ? .19 : .25
      : delivery === 'silk' ? .31
      : delivery === 'arrow' ? repeat ? .189 : .29
      : moving ? Math.min(0.3, Math.max(0.196, distance / 1680))
      : this.hits.length > 8 ? (repeat ? 0.106 : 0.13)
        : this.hits.length > 4 ? 0.143 : (repeat ? 0.192 : 0.178);
    const resume = this.interruptedAt !== undefined;
    this.interruptedAt = undefined;
    this.resumedAt = resume ? this.time : undefined;
    if (pose) this.previousPose = { ...pose };
    this.launchAt = this.time + (resume ? 0.085 : 0);
    // A repeated stroke has a recoil and a second acceleration. Long
    // area sweeps only stretch the connecting step between columns.
    const ultimate = this.cast.skillKind === 'ultimate';
    const beat = !ultimate ? 1 : delivery === 'avatar' ? (this.last ? 1.61 : 1.29) :
      delivery === 'arrow' ? 1.26 : delivery === 'silk' ? 1.3 :
      this.hits.length <= 4 ? (this.last ? 1.38 : 1.17) : 1.1;
    this.contactAt = this.launchAt + duration * beat;
    this.swung = false;
    this.phase = 'approach';
  }

  sample(home: Point, target: Point, width: number, height: number, reduced: boolean, arena?: ArenaShape,
    sampleLaunch?: number, out?: MotionFrame): MotionFrame {
    const scale = motionScale(width, height);
    // Keep the same weapon hand for the whole action. Choosing it again on a
    // column change would mirror the performer through the target in one frame.
    // On the centre lane lead with Pangu's painted axe hand, leaving the
    // right-facing head outside the haft. Outer lanes still turn inward.
    const leftGrip = arena && !arena.split && !reduced && !this.strong && this.technique.motif==='genesis';
    const side = this.side ??= target.x >= width*.5 + (leftGrip?1:-1)*Math.min(22,width*.06) ? 1 : -1;
    const hand = this.hand ??= Math.abs(target.x - home.x) > 94 ? Math.sign(target.x - home.x) : home.x > width * 0.5 ? -1 : 1;
    const windup = smooth((this.time - this.windupAt) / (this.firstContact - this.windupAt) *
      (this.cast.skillKind === 'ultimate' ? 1.98 : 2.2));
    const launch = sampleLaunch ?? clamp((this.time - this.launchAt) / (this.contactAt - this.launchAt));
    const thrust = this.technique.delivery === 'thrust';
    const cleave = this.technique.delivery === 'cleave';
    const travel = this.index > 0 ? 1 : thrust ? smooth((launch - .067) * 1.233) :
      cleave ? smooth(launch * 1.081) : smooth(launch * 1.179);
    const recover = this.phase === 'recovery' && sampleLaunch === undefined ?
      smooth((this.time - this.contactAt - 0.05) / (this.recovery - 0.055)) : 0;
    const fadeStart = this.phase === 'between' ? 0.38 : 0.07;
    const retreat = this.interruptedAt === undefined ? 0 : smooth((this.time - this.interruptedAt) / 0.23);
    const ready = this.resumedAt === undefined ? 1 : smooth((this.time - this.resumedAt) / 0.14);
    const tail = this.cast.skillKind === 'ultimate' ? .493 : this.strong ? .32 : .19;
    const fade = ready * (1 - retreat) * (1 - smooth((this.time - this.contactAt - fadeStart) / tail));
    const sweepTarget: Point = out?.sweepTarget ?? { x: target.x, y: target.y };
    if (this.previousPoint) {
      const sk = smooth(launch);
      sweepTarget.x = mix(this.previousPoint.x, target.x, sk);
      sweepTarget.y = mix(this.previousPoint.y, target.y, sk);
    } else {
      sweepTarget.x = target.x;
      sweepTarget.y = target.y;
    }
    const dx = target.x - home.x;
    const dy = target.y - home.y;
    const distance = Math.max(1, Math.hypot(dx, dy));
    const ux = dx / distance;
    const uy = dy / distance;
    const intensity = (1 - recover) * (reduced ? 0.2 : 1) * (1 - 0.84 * retreat);
    const anticipation = windup * (1 - travel);
    const strength = this.strong ? 1.42 : 1;
    const actor: ActorPose = out?.actor ?? { x: home.x, y: home.y, roll: 0, lift: 0, pulse: 0, tiltX: 0, tiltY: 0 };
    actor.x = home.x; actor.y = home.y; actor.roll = 0; actor.lift = 0; actor.pulse = 0; actor.tiltX = 0; actor.tiltY = 0;

    if (this.close && !this.strong) {
      // Sidestep a same-column ally; the gap is bridged by the blade, not the card.
      // The great axe needs its own reach. Otherwise the short contact gap
      // shrinks the haft just as its heavy head meets the foe.
      const reach = arena?.split ?
        Math.max(38, Math.min((cleave ? 188 : 159) * scale, arena.unitW * (cleave ? 1.54 : 1.352))) :
        cleave && arena ? Math.max(67, Math.min(116, arena.unitH*.976)) : width < 700 ? 67 : 78;
      const stride = Math.max(0, distance - reach);
      const lunge = -(thrust ? 23 : 17) * strength * anticipation + stride * travel;
      const hop = Math.sin(Math.PI * travel);
      const upswing = hop * (cleave ? 39 : thrust ? 11 : 21) * scale;
      const sidestep = (hop * Math.min(thrust ? 11 : 23, distance * 0.125) +
        Math.min(84, width * 0.12) * travel * Math.abs(uy)) * side * (uy < 0 ? 1 : -1);
      actor.x += (ux * lunge + uy * sidestep) * intensity;
      actor.y += (uy * lunge - ux * sidestep - upswing + anticipation * (thrust ? 9 : 5)) * intensity;
      actor.roll = side * (-.174 * anticipation + .176 * travel + (cleave ? -.143 : thrust ? .137 : -.036) * hop) * intensity;
      actor.lift = (windup * .32 + hop * (thrust ? 1.04 : 1.61)) * intensity;
      actor.pulse = (.112 * travel - .068 * anticipation + .11 * hop) * intensity;
      actor.tiltX = (.33 * anticipation - .3 * hop) * side * intensity;
      actor.tiltY = (-0.21 * travel + 0.3 * anticipation) * intensity;
      // A blocked melee lunge stops at the near rim. Carry the grip back
      // with it so the weapon retains its length. The impact/HP anchor is
      // still the card centre, including when the frame is sampled again.
      if (!reduced && !this.index && this.last) {
        const hit = this.hits[0], h = arena?.unitH ?? 111 * scale;
        if (hit?.shieldAbsorbed && !hit.amount) {
          const nx = actor.x - target.x, ny = actor.y - target.y;
          const stop = h * .523 * smooth((launch - .32) / .58) / Math.max(1, Math.hypot(nx, ny / 1.09));
          sweepTarget.x = target.x + nx * stop;
          sweepTarget.y = target.y + ny * stop;
          actor.x += nx * stop * intensity * .87;
          actor.y += ny * stop * intensity * .87;
        } else if (hit?.dodged && this.phase === 'recovery' && sampleLaunch === undefined) {
          // The blade follows through into empty space as the victim slips
          // towards the middle of the screen on the opposite side.
          const slip = h * smooth((this.time - this.contactAt) / .128);
          sweepTarget.x = target.x + (target.x < width * .5 ? -.32 : .32) * slip;
          sweepTarget.y = target.y + uy * .18 * slip;
        }
      }
    } else if (this.support) {
      const rise = windup * intensity;
      actor.y -= (14 + 6 * strength) * rise;
      actor.lift = rise;
      actor.roll = Math.sin(this.time * 3) * rise * 0.055;
      actor.tiltY = (0.2 - travel * 0.26) * rise;
      actor.pulse = (0.07 + 0.035 * travel) * rise;
    } else {
      const draw = this.technique.delivery === 'arrow';
      const leap = this.technique.delivery === 'silk';
      const gather = (draw || leap ? -21 : -10) * anticipation;
      const release = (this.technique.delivery === 'avatar' ? 29 : leap ? arena?.split ? 35 : 6 : 13) * travel;
      actor.x += ux * (gather + release) * intensity;
      actor.y += (uy * (gather + release) - windup * (draw ? 0 : 13)) * intensity;
      if (leap) actor.y -= (arena?.split ? 36 : 15) * scale * Math.sin(Math.PI * travel) * intensity;
      actor.roll = (-0.11 * anticipation + 0.1 * travel) * side * intensity;
      actor.lift = windup * strength * intensity;
      actor.tiltX = (0.26 * anticipation - 0.12 * travel) * side * intensity;
      actor.tiltY = -0.17 * windup * intensity;
      actor.pulse = (0.12 * windup - 0.08 * travel) * intensity;
    }
    // A short preparation unique to the instrument. The offset vanishes
    // exactly at contact, so the sampled melee tip and hurtbox stay coupled.
    if(!reduced && !this.index){
      const beat=Math.sin(launch*Math.PI)*intensity;
      const spring=beat*scale*(this.strong?1:.73);
      const load=anticipation*intensity*scale;
      switch(this.cast.deityId){
        case 'sun_wukong': actor.y-=23*spring; actor.roll+=hand*.19*beat;break;
        case 'nezha': actor.y-=16*spring;actor.x+=hand*11*spring;break;
        case 'yang_jian': actor.y-=9*load;actor.tiltX+=hand*.19*beat;break;
        case 'pangu': actor.y+=11*load-21*spring;actor.roll-=hand*.16*beat;break;
        case 'xingtian': actor.roll-=hand*.24*beat;actor.x-=hand*13*load;break;
        case 'hou_yi': actor.x-=hand*15*load;actor.roll+=hand*.16*beat;break;
        case 'ao_bing': actor.y+=9*load-8*spring;actor.tiltY-=.14*beat;break;
        case 'niu_mowang': case 'boss_niumowang':
          actor.y+=14*load+8*spring;actor.roll+=hand*.17*beat;break;
        case 'zhu_bajie':actor.roll+=hand*.25*beat;actor.x-=hand*12*spring;break;
        case 'tongtian':actor.y-=24*load;actor.tiltX-=hand*.21*beat;break;
        case 'yuanshi':actor.y-=20*spring;actor.pulse+=.09*beat;break;
        case 'wen_zhong':case 'boss_wenzhong':
          actor.roll+=hand*Math.sin(2*Math.PI*launch)*.16*beat;break;
        case 'hong_haier':actor.y-=21*spring;actor.roll-=hand*.14*beat;break;
        case 'tieshan':actor.roll-=hand*.26*beat;actor.tiltY+=.21*beat;break;
        case 'yunxiao':actor.x-=hand*18*spring;actor.y-=11*load;break;
        case 'leizhenzi':actor.y-=31*spring;actor.tiltY+=.2*beat;break;
        case 'shen_gongbao':actor.x-=hand*19*spring;actor.roll+=hand*.12*beat;break;
        case 'nuwa':actor.y-=17*spring;actor.pulse+=.074*beat;break;
        case 'laojun':actor.roll+=.17*beat;actor.y-=11*load;break;
        case 'fuxi':actor.tiltX+=.23*beat;actor.pulse+=.074*load;break;
        case 'zhao_gongming':actor.x+=hand*18*spring;actor.tiltX+=.14*beat;break;
        case 'guanyin':actor.y-=14*load;actor.lift+=.7*beat;break;
        case 'jiang_ziya':actor.roll-=hand*.14*beat;actor.y+=12*spring;break;
        case 'tang_sanzang':actor.lift+=.96*beat;actor.pulse+=.1*beat;break;
        case 'sha_wujing':actor.x+=hand*9*spring;actor.roll-=hand*.2*beat;break;
        case 'baize':actor.y-=11*spring;actor.tiltX-=hand*.19*beat;break;
        case 'boss_luohou':actor.pulse+=.18*beat;actor.y-=21*load;break;
        case 'boss_lijing':actor.y-=25*load;actor.y+=12*spring;break;
        case 'boss_aobing':actor.y-=26*spring;actor.roll+=hand*.19*beat;break;
      }
    }
    let chargeY=home.y;
    if (!reduced && arena && !arena.split && this.strong &&
      (aboveCaster.has(this.technique.motif) ||
       (this.cast.skillKind==='ultimate' ? this.technique.motif==='strings' : altarCards.has(this.technique.motif)))) {
      const below=home.y>height*.5;
      const front=below?arena.coordinates('player',1):arena.coordinates('enemy',4);
      if (Math.abs(home.x-front.x)<arena.unitW*.43 && Math.abs(home.y-front.y)<arena.unitH*.42) {
        const room=Math.min(arena.unitH*.374,Math.max(0,arena.pitch-arena.unitH*1.103));
        // Project onto the floor the caster steps back onto. The seal stays
        // there as the actor rises, rather than lifting across the portrait.
        if(below)chargeY+=room*.78;
        const linger=this.volley?this.waveAt(this.waveOrder.length-1):0;
        // The medic can also receive the spell. Let the card rise to
        // meet the filaments before the first support pulse arrives.
        const settle=this.support?smooth((launch-.263)/.531):
          this.phase==='recovery'?smooth((this.time-this.contactAt-linger-.094)/.482):0;
        const load=smooth(windup*1.413)*(1-settle)*intensity;
        actor.y+=((below?room:-room)+(home.y-actor.y)*.716)*load;
      }
    }
    if (this.index && this.previousPose && launch < 1) {
      const shift = smooth(launch);
      const hop = Math.sin(launch * Math.PI) * intensity;
      actor.x = mix(this.previousPose.x, actor.x, shift);
      actor.y = mix(this.previousPose.y, actor.y, shift) - hop * (this.close ? 17 : 3) * scale;
      actor.lift = mix(this.previousPose.lift, actor.lift, shift) + hop * (this.close ? 0.95 : 0.18);
      actor.roll = mix(this.previousPose.roll, actor.roll, shift) - hop * (this.close ? 0.16 : 0.036) * side;
      actor.tiltX = mix(this.previousPose.tiltX, actor.tiltX, shift);
      actor.tiltY = mix(this.previousPose.tiltY, actor.tiltY, shift);
      actor.pulse = mix(this.previousPose.pulse, actor.pulse, shift);
    }
    if (out) {
      out.action = this;
      out.target = target;
      out.home = home;
      out.chargeY = chargeY;
      (out.receivers ??= []).length = 0;
      out.relaySites = undefined;
      out.windup = windup;
      out.launch = launch;
      out.travel = travel;
      out.recover = recover;
      out.fade = fade;
      out.width = width;
      out.height = height;
      out.arena = arena;
      out.scale = scale;
      out.side = side;
      out.hand = hand;
      out.reduced = reduced;
      return out;
    }
    return { action: this, actor, target, sweepTarget, home, chargeY, receivers: [], windup, launch, travel, recover, fade, width, height, arena, scale, side, hand, reduced };
  }
}
