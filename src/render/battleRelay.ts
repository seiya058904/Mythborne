import type { BattleEvent } from '../types';
import { isBuff, isDebuff } from '../engine/status';
import { add, Brush, GOLD, IVORY, RED } from './battleBrush';
import { clamp, lerpPoint, smooth, type MotionFrame, type Point, type RGB, type SkillTrack } from './battleMotion';
import { apparitionPose } from './battleVision';
import { cardLayout } from './cardStage';
import type { FloatingCallout } from './choreographer';
import type { GlEngine } from './glEngine';

interface Flight {
  source?: string; // the cauldron, when omitted
  target: string;
  start: number;
  end: number;
}

const ensembles = ['yuanshi','fuxi','tieshan','leizhenzi','baize','pangu','hongjun','donghuang','xifang','yuhuang'];

/** One contact clock for the second leg of a spell. Only the real receipts
 * can create a flight. Never put a hostile target in a healing pass, or a
 * return target in the list of cards being struck by an area attack. */
export class BattleRelay {
  readonly flights: Flight[] = [];
  readonly captions: FloatingCallout[] = [];
  readonly pending: { ev: BattleEvent; at: number; next?: BattleEvent }[] = [];
  private readonly arrivals = new Map<BattleEvent,number>();
  private readonly transfers = new Set<BattleEvent>();
  private readonly debuffs = new Set<BattleEvent>();
  private readonly foes = new Set<string>();
  readonly locks = new Map<string,number>();
  launch?: number;

  get elixir() { return this.foes.size > 0; }

  static needed(a: SkillTrack) {
    const id = a.cast.deityId;
    return a.strong && (a.volley || id === 'laojun' ||
      a.hits.length === 1 && (ensembles.includes(id) || id === 'luohou' || id === 'yunxiao' || id === 'shen_gongbao'));
  }

  constructor(a: SkillTrack, queue: readonly BattleEvent[], allies: readonly string[], enemies: readonly string[]) {
    const {deityId:id,casterUid} = a.cast;
    if (id === 'zhu_bajie' || id === 'wen_zhong') return; // authored tide and lightning
    const last = a.waveOrder.at(-1) ?? a.hits.at(-1)?.targetUid;
    const finish = a.volley ? a.waveAt(a.waveOrder.length-1) : 0;
    let victim: string | undefined;
    let due = 0;
    let prior: string | undefined;
    const interrupted = new Set<string>();
    for (const ev of queue) {
      if (['cast','round_start','action_cancelled','battle_end','card_played','treasure_cast'].includes(ev.type) ||
          ev.type === 'damage' && ev.isDot || ev.type === 'rage' && ev.delta === -100) break;
      if (id === 'laojun') {
        if ((ev.type === 'rage' && ev.delta < 0 || ev.type === 'status' && ev.applied && isDebuff(ev.kind)) &&
            enemies.includes(ev.targetUid)) {
          this.debuffs.add(ev);
          this.foes.add(ev.targetUid);
        }
        continue;
      }
      if (ev.type === 'damage' && a.hits.includes(ev)) victim = ev.targetUid;
      if (!victim || !last) continue;
      if (ev.type === 'array_deployed' && id === 'fuxi' && allies.includes(ev.array.anchorUid)) {
        this.arrivals.set(ev,finish + .68);
        continue;
      }
      if (ev.type === 'guardian_triggered' && ev.savedUid) interrupted.add(ev.savedUid);
      if (!('targetUid' in ev) || !ev.targetUid || !allies.includes(ev.targetUid)) continue;
      if (id === 'luohou' && ev.type === 'status' && ev.demonSoulsAfter != null) {
        // A kill can grant a soul between two heals. Only its stack counter changes.
        this.arrivals.set(ev, Math.max(due,finish+.31));
        continue;
      }
      if (!(ev.type === 'rage' && ev.delta > 0 ||
            ev.type === 'status' && ev.applied && !ev.pulse && isBuff(ev.kind) ||
            (ev.type === 'shield' || ev.type === 'heal' && !ev.revive) && ev.sourceUid === casterUid && ev.amount > 0)) {
        interrupted.add(ev.targetUid);
        continue;
      }
      // A self-trigger can brighten on impact without a second projectile.
      const transfer = (id === 'xingtian' || id === 'niu_mowang' || id === 'luohou') && ev.type === 'heal' ||
        id === 'yunxiao' && ev.type === 'shield' ||
        (id === 'yunxiao' || id === 'shen_gongbao') && ev.type === 'rage';
      const source = transfer ? victim : last;
      // A final axe reaction can separate the last direct hit from the
      // wards. That cast still returns to its caster along with the team.
      const group = a.groupSupport || id === 'fuxi' || id === 'pangu' && a.cast.skillKind === 'ultimate';
      const draw = transfer || ensembles.includes(id) && (ev.targetUid !== casterUid || group);
      if (!draw && (ev.type === 'shield' || ev.type === 'heal')) continue;
      if (transfer) this.transfers.add(ev);
      // An area spell can strike in a different order from its engine
      // snapshots. Never rewind one beneficiary's rage, shield or health.
      const delay = transfer ? .46 : draw ? .68 : .055;
      due = Math.max(due + (transfer && prior && prior !== source ? .059 : 0),finish + delay);
      this.arrivals.set(ev,due);
      prior = source;
      if (draw && !this.flights.some(p=>p.source===source && p.target===ev.targetUid)) {
        this.flights.push({source,target:ev.targetUid,start:due-delay+.044,end:due});
      }
      // Group wards and heals land on successive cards. The existing
      // particles and number own that same beat at the end of each arc.
      if (!transfer && (ev.type === 'shield' || ev.type === 'heal')) due += a.groupSupport ? .068 : .054;
    }
    // A counter, rescue or other independent update can carry a complete
    // snapshot. Leave that card on the original clock so it cannot recover
    // an obsolete shield, or be revived by a heal from before the counter.
    if (interrupted.size) {
      for (const ev of this.arrivals.keys()) {
        if ('targetUid' in ev && ev.targetUid && interrupted.has(ev.targetUid)) {
          this.arrivals.delete(ev);
          this.transfers.delete(ev);
        }
      }
      for (let i=this.flights.length-1;i>=0;--i) {
        if (interrupted.has(this.flights[i].target)) this.flights.splice(i,1);
      }
    }
  }

  // The bulk volley is dispatched in engine order. Stage just the friendly
  // receipts interleaved with the direct hits; the rest use the queue gate.
  hold(ev: BattleEvent, next: BattleEvent | undefined, age: number): boolean {
    const at = this.arrivals.get(ev);
    if (at === undefined || at <= age) return false;
    this.pending.push({ev,at,next});
    return true;
  }

  handles(ev: BattleEvent) { return this.arrivals.has(ev) || this.debuffs.has(ev); }
  isTransfer(ev: BattleEvent) { return this.transfers.has(ev); }

  waitFor(ev: BattleEvent, age: number): boolean {
    if (!this.debuffs.has(ev)) return (this.arrivals.get(ev) ?? 0) > age;
    // Cleanses, shields and heals can take different amounts of time.
    // Open the furnace only when the last friendly receipt has landed.
    if (this.launch === undefined) {
      this.launch = age + .05;
      let n = 0;
      for (const target of this.foes) {
        this.flights.push({target,start:this.launch+n++*.022,end:this.launch+.59});
      }
    }
    if (age < this.launch+.59) return true;
    if (ev.type === 'status' && ev.kind === 'stun') this.locks.set(ev.targetUid,age);
    return false;
  }
}

function furnace(f: MotionFrame) {
  if (f.action.cast.skillKind === 'ultimate') {
    const {anchor} = apparitionPose(f);
    return f.action.awakened ? anchor(.837,.227) : anchor(.826,.533);
  }
  // Same animated lip as the bronze furnace in cardWards.
  const {d,center,side,age,flight} = cardLayout(f);
  const w=d*(.631+.198*f.windup-.183*flight);
  const lift=.029+.075*smooth((flight-.062)/.938);
  return add(center,-side*w*.074,w*(Math.sin(age*4.11)*.055-lift-.284-.297*f.windup));
}

const JADE: RGB = [.21,.94,.77];
const SKY: RGB = [.55,.87,1];

export function drawRelay(gl: GlEngine, f: MotionFrame): void {
  const a=f.action, relay=a.relay, sites=f.relaySites;
  if (!sites || !relay?.flights.length || f.reduced || a.phase!=='recovery') return;
  const age=a.time-a.contactAt;
  if (!relay.flights.some(p=>age>=p.start && age<p.end+.44)) return;
  const b=new Brush(gl,f);
  const radius=Math.max(3.1, Math.min(7,(f.arena?.unitW ?? 90)*.066));
  const origin=relay.elixir ? furnace(f) : undefined;
  gl.beginFxBatch();
  if (origin) {
    const glow=1-smooth((age-relay.launch!-.1)/.29);
    b.quad(origin,12*radius,12*radius,RED,.83*glow,0,1,0);
    b.star(origin,9*radius,IVORY,glow,age*.9);
  }
  for (const [i,p] of relay.flights.entries()) {
    const victim=p.source ? sites.get(p.source) : undefined;
    const from=victim ? {x:victim.baseX,y:victim.baseY} : origin;
    const target=sites.get(p.target);
    if (!from || !target || age<p.start || age>=p.end+.44) continue;
    const to={x:target.baseX,y:target.baseY};
    const progress=clamp((age-p.start)/(p.end-p.start));
    const t=progress*(.63+.37*progress);
    const arc=(k:number):Point=>{
      const lift=4*k*(1-k)*radius;
      return add(lerpPoint(from,to,k),f.arena?.split ? 0 : (to.x>f.width*.5?1:-1)*lift*(5+i%3*2),
        -lift*(f.arena?.split ? 8+i%4*2.6 : 5));
    };
    const head=arc(t);
    const siphon=a.cast.deityId==='luohou';
    const tint:RGB=siphon ? [1,.046,.154] : origin ? RED : a.cast.deityId==='fuxi' ? GOLD : JADE;
    const core=origin||siphon||a.cast.deityId==='hongjun' ? GOLD : SKY;
    const trail=1-smooth((age-p.end)/.129);
    const tail=arc(Math.max(0,t-.32));
    const middle=arc((Math.max(0,t-.32)+t)*.5);
    b.ribbon(tail,middle,head,radius*1.8,tint,trail*.91);
    b.ribbon(tail,middle,head,radius*.53,IVORY,trail*.93);
    b.wisp(arc(Math.max(0,t-.132)),head,core,trail*.92,radius*3.11);
    b.quad(head,radius*6,radius*6,tint,trail*.92,0,1,0);
    b.star(head,radius*3.71,IVORY,trail,.14+i*.51);
    if (age>=p.end) {
      const bloom=smooth((age-p.end)/.31);
      const d=radius*(4+8*bloom);
      b.quad(to,d,d,core,(1-bloom)*.93,0,2,0);
      b.star(to,radius*7,IVORY,(1-bloom)*.82,i*.61+bloom);
      const lock=relay.locks.get(p.target);
      if (lock!==undefined) {
        const strength=1-smooth((age-lock)/.35);
        for (const side of [-1,1]) b.quad(to,radius*11,radius*4,GOLD,strength*.96,side*.59,2,0);
      }
    }
  }
  gl.flushFxBatch(a.time,false);
  gl.flushFxBatch(a.time,true);
}
