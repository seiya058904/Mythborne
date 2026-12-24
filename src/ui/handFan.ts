import { DEITIES } from '../data/deities';
import { TREASURES } from '../data/treasures';
import { previewCardPlay } from '../engine/battleEngine';
import type { GlEngine } from '../render/glEngine';
import type { BattleState, CardPlayPreview, CombatCardInstance } from '../types';
import { fanPose, type BattleLayout } from './battleLayout';
import { CardTargetingArcOverlay,getCardAccentHex,getCardTierLabel,type CardFlightRect,type CardTargetPoint } from './cardFlight';
import { portrait } from './catalogue';
import './handFan.css';

interface HandFanCallbacks {
  onHoverCard(uid:string|null,preview:CardPlayPreview|null):void;
  onPlayCard(uid:string):void;
  onTuckCard(uid:string):void;
  onHoverCardSfx(index:number,count:number):void;
  onCardLiftSfx():void;
  onCastReadySfx():void;
  onCardDealSfx(count:number):void;
  getTargetPoints(preview:CardPlayPreview):CardTargetPoint[];
  onCardFlightLaunch(card:CombatCardInstance,rect:CardFlightRect,preview:CardPlayPreview,done:()=>void):void;
  onTuckFlightLaunch(card:CombatCardInstance,rect:CardFlightRect):void;
}

type Drag={
  id:number; uid:string; x:number; y:number; last:number; time:number; velocity:number;
  ready:boolean; moved:boolean; sweeping:boolean; rotation:number; origin:number;
};
const clamp=(x:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,x));
function cardFace(c:CombatCardInstance,gl:GlEngine) {
  const kind=c.category==='deity'||c.category==='treasure'?c.category:'scroll';
  const owner=kind==='deity'?DEITIES[c.sourceId].name:kind==='treasure'?TREASURES[c.sourceId].name:'';
  const skill=kind==='deity'?DEITIES[c.sourceId].exclusive.skill.name.split('·')[0]:c.name;
  const accent=getCardAccentHex(c);
  const label=getCardTierLabel(c);
  return `<span class="hc-paint" style="--accent:${accent}">
    <span class="hc-edge"></span>
    <b class="hc-cost">${c.cost}</b>
    <span class="hc-art ${kind}">${portrait(gl,kind,c.sourceId)}</span>
    <span class="hc-owner">${owner||label}</span>
    <strong class="hc-name">${skill}</strong>
    <span class="hc-foot"><span>${owner?label:'秘卷'}</span><span class="hc-hint"></span></span>
    <span class="hc-seal">封存</span>
    <span class="hc-glare"></span>
  </span>`;
}

/** Each card has a stable hit area. Its painted face can lean and lift without
 * changing the hit test for the mouse or neighbours. One pointer owns a drag. */
export class HandFanController {
  private container?:HTMLElement;
  private state?:BattleState;
  private active=false;
  private reduced=false;
  private cards=new Map<string,HTMLButtonElement>();
  private shown=new Set<string>();
  private flight:string|null=null;
  private armed:string|null=null;
  private hover:string|null=null;
  private drag?:Drag;
  private arc=new CardTargetingArcOverlay();
  private bindings=new AbortController();
  private step=0;
  private arcRevision=0;

  constructor(private cb:HandFanCallbacks) {
    const opts={signal:this.bindings.signal};
    window.addEventListener('pointerdown',e=>{
      if(this.armed && !this.drag && !(e.target as Element)?.closest('.hand-card,.card-preview-callout')) this.cancel();
    },opts);
    window.addEventListener('pointermove',e=>this.move(e),opts);
    window.addEventListener('pointerup',e=>this.release(e),opts);
    window.addEventListener('pointercancel',e=>{ if(this.drag?.id===e.pointerId)this.cancel(); },opts);
    window.addEventListener('keydown',e=>{
      if(e.key==='Escape' && this.active && (this.armed||this.drag)) this.cancel();
    },opts);
    window.addEventListener('blur',()=>this.cancel(),opts);
  }
  public dispose() {
    this.bindings.abort();
    this.reset();
    this.arc.dispose();
  }
  public setReducedMotion(enabled:boolean) {
    this.reduced=enabled;
    this.arc.setReducedMotion(enabled);
  }
  public isCardInFlight() { return this.flight!==null; }
  public setCardInFlight(uid:string,flag:boolean) {
    if (flag) {
      this.cancel();
      this.flight=uid;
    } else if (uid===this.flight) this.flight=null;
    this.cards.get(uid)?.classList.toggle('is-flying-out',flag||!this.state?.hand.some(c=>c.uid===uid));
    if (this.container) this.container.inert=flag||!this.active;
  }
  public getCardRect(uid:string):CardFlightRect|null {
    const el=this.cards.get(uid);
    if (!el?.isConnected) return null;
    const box=el.firstElementChild!.getBoundingClientRect();
    const w=el.offsetWidth,h=el.offsetHeight;
    return {x:box.x+(box.width-w)*.5,y:box.y+(box.height-h)*.5,w,h,face:el.firstElementChild as HTMLElement,
      rotDeg:this.drag?.rotation??(this.armed===uid||this.hover===uid?0:parseFloat(el.style.getPropertyValue('--fan-rot'))||0)};
  }
  public isArmed(){ return !!this.armed && !this.drag; }
  public canExchange() {
    const s=this.state;
    return !!(this.active && s&&!s.tuckUsedThisRound&&(s.drawPile.length||s.discardPile.length));
  }
  public hideTargetingArc(){ this.cancel(); }
  public reset() {
    this.cancel();
    this.shown.clear();
    this.cards.clear();
    this.flight=null;
    this.active=false;
    this.container=undefined;
    this.state=undefined;
  }
  public cancel() {
    const any=this.drag||this.armed||this.hover;
    this.finishDrag();
    this.armed=null;
    this.hover=null;
    this.arcRevision++;
    this.arc.hide();
    if(any) {
      this.arrange();
      this.cb.onHoverCard(null,null);
    }
  }
  public command(action:string) {
    if(action==='cancel') { this.cancel(); return; }
    const uid=this.armed;
    if(!this.active||this.flight||!this.state||!uid) return;
    const c=this.state.hand.find(x=>x.uid===uid);
    const rect=this.getCardRect(uid);
    if(!c||!rect) return;
    if(action==='tuck' && this.canExchange()) {
      this.cancel();
      this.cb.onTuckFlightLaunch(c,rect);
      this.cb.onTuckCard(uid);
    }
    if(action==='play') this.play(uid,rect);
  }

  public render(host:HTMLElement,s:BattleState,gl:GlEngine,board:BattleLayout,busy:boolean,auto:boolean,speed:number) {
    if(host!==this.container) {
      this.reset();
      this.container=host;
    }
    this.state=s;
    this.active=!busy && !auto && s.phase==='player_planning';
    if(!this.active) this.cancel();
    host.inert=!this.active||!!this.flight;
    // During a round the engine has already drawn the future hand. Keep the
    // previous set completely inert until the draw event has finished.
    if(busy) return;
    const hand=s.hand;
    const gone=[...this.cards].filter(([id])=>!hand.some(c=>c.uid===id));
    for(const [id,el] of gone) {
      this.cards.delete(id);
      this.shown.delete(id);
      el.remove();
    }
    host.querySelector('.hand-empty-hint')?.remove();
    if(!hand.length) {
      if(!auto) host.innerHTML='<div class="hand-empty-hint">手中无牌，可直接演武</div>';
      return;
    }
    const width=host.clientWidth;
    const entries=hand.map((c,i)=>({c,i,...fanPose(hand.length,i,board,width)}));
    this.step=entries[0].step;
    host.classList.toggle('dense',hand.length>=5 && this.step<board.handW*.68);
    const newcomers=entries.filter(e=>!this.shown.has(e.c.uid));
    const origin=document.getElementById('btn-open-draw-pile')?.getBoundingClientRect();
    const from=origin ? {x:origin.left+origin.width/2-window.innerWidth/2,
      y:origin.top+origin.height/2-(window.innerHeight-board.fanHeight/2-(board.stack?54:10))}:null;
    for(const {c,i,offsetX,arcY,deg} of entries) {
      const p=previewCardPlay(s,c.uid);
      let el=this.cards.get(c.uid);
      if(!el) {
        el=this.make(c,gl);
        this.cards.set(c.uid,el);
      }
      if (host.children[i]!==el) host.insertBefore(el,host.children[i]||null);
      el.dataset.idx=String(i);
      el.style.setProperty('--fan-x',`${offsetX}px`);
      el.style.setProperty('--fan-y',`${arcY}px`);
      el.style.setProperty('--fan-rot',`${deg}deg`);
      el.style.setProperty('--z',String(10+i));
      el.classList.toggle('unplayable',!p.playable);
      el.classList.toggle('sealed',!!c.sealed);
      el.classList.toggle('playable',p.playable);
      el.classList.toggle('is-flying-out',this.flight===c.uid);
      el.querySelector('.hc-cost')!.classList.toggle('lack',s.spirit<c.cost);
      el.querySelector('.hc-hint')!.textContent=c.sealed?'封存':!p.playable?(s.spirit<c.cost?'缺灵':'不可用'):c.reusable?'循环':'消耗';
      el.setAttribute('aria-label',`${c.name} · ${c.cost} 灵力 · ${p.playable?c.desc:p.reason}`);
      if(this.shown.has(c.uid))continue;
      this.shown.add(c.uid);
      if(from && !this.reduced && speed<3) {
        const at=newcomers.findIndex(e=>e.c.uid===c.uid);
        el.animate([
          { opacity:0,transform:`translate(${from.x}px,${from.y}px) rotate(-23deg) scale(.44)`,offset:0 },
          { opacity:1,offset:.27 },
          { transform:`translate(${offsetX*.86}px,${arcY-board.fanHeight*.26}px) rotate(${deg-5}deg) scale(.93)`,offset:.67 },
          { opacity:1,transform:`translate(${offsetX}px,${arcY}px) rotate(${deg}deg) scale(1)`,offset:1 },
        ],{duration:425/speed,delay:at*61/speed,fill:'backwards',easing:'cubic-bezier(.2,.5,.3,1)'});
      }
    }
    if(newcomers.length && speed<3) this.cb.onCardDealSfx(newcomers.length);
    this.arrange();
  }

  private make(c:CombatCardInstance,gl:GlEngine) {
    const el=document.createElement('button'),uid=c.uid;
    el.className=`hand-card cat-${c.category}${c.treasureTier?' tier-'+c.treasureTier:''}`;
    el.dataset.cardUid=uid;
    el.innerHTML=cardFace(c,gl);
    el.onpointerenter=e=>{
      if(this.drag||!this.active||this.flight||this.armed||e.pointerType==='touch') return;
      this.focus(uid,false);
    };
    el.onpointermove=e=>{
      if(this.hover!==uid||this.drag||this.reduced||e.pointerType==='touch') return;
      const b=el.getBoundingClientRect();
      const x=clamp((e.clientX-b.left)/b.width,0,1);
      const y=clamp((e.clientY-b.top)/b.height,0,1);
      el.style.setProperty('--lean',`${(x-.5)*13}deg`);
      el.style.setProperty('--bend',`${(.5-y)*8}deg`);
      el.style.setProperty('--glare',`${100*x}% ${100*y}%`);
    };
    el.onpointerleave=()=>{
      el.style.removeProperty('--lean');el.style.removeProperty('--bend');
      if(this.hover===uid && !this.armed && !this.drag) this.cancel();
    };
    el.onpointerdown=e=>{
      if(!this.active||this.flight||this.drag||e.button!==0||!e.isPrimary)return;
      e.preventDefault();
      for(const a of el.getAnimations()) a.cancel();
      this.drag={uid,id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,time:e.timeStamp,velocity:0,
        rotation:0,ready:false,moved:false,sweeping:false,origin:Number(el.dataset.idx)};
      el.setPointerCapture(e.pointerId);
      this.cb.onCardLiftSfx();
      this.focus(uid,false);
    };
    el.onfocus=()=>{ if(el.matches(':focus-visible')&&!this.armed) this.focus(uid,false); };
    el.onblur=()=>{ if(!this.drag && !this.armed && this.hover===uid) this.cancel(); };
    el.onclick=e=>{
      if(e.detail!==0||!this.active||this.flight)return;
      if(this.armed===uid)this.command('play'); else this.focus(uid,true);
    };
    return el;
  }
  private focus(uid:string,arm:boolean) {
    if(!this.active||!this.state||this.flight)return;
    const card=this.state.hand.find(c=>c.uid===uid);
    if(!card)return;
    if(this.hover!==uid)this.cb.onHoverCardSfx(Number(this.cards.get(uid)?.dataset.idx),this.state.hand.length);
    if(arm) this.armed=uid;
    this.hover=uid;
    this.arrange();
    const p=previewCardPlay(this.state,uid);
    this.cb.onHoverCard(uid,p);
    const rev=++this.arcRevision;
    if(arm && p.playable && innerWidth>1090 && innerHeight>520){
      const at=performance.now();
      const step=()=>{
        if(rev!==this.arcRevision||this.drag||this.armed!==uid) return;
        this.trace(uid,false);
        if(performance.now()-at<230) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    } else this.arc.hide();
  }
  private arrange() {
    const selected=this.drag?.uid||this.armed||this.hover;
    const at=selected?Number(this.cards.get(selected)?.dataset.idx):-1;
    this.cards.forEach((el,uid)=>{
      const n=Number(el.dataset.idx)-at;
      const shift=at>=0 && !this.reduced ? Math.sign(n)*Math.max(0,Math.min(28,this.step*.33)-(Math.abs(n)-1)*8) : 0;
      el.style.setProperty('--part',`${shift}px`);
      el.classList.toggle('is-hovered',selected===uid);
      el.classList.toggle('click-armed',this.armed===uid);
      el.setAttribute('aria-pressed',String(this.armed===uid));
    });
  }
  private trace(uid:string,ready:boolean) {
    if(!this.state)return;
    const p=previewCardPlay(this.state,uid),r=this.getCardRect(uid);
    const c=this.state.hand.find(x=>x.uid===uid);
    if(!r||!c||!p.playable){this.arc.hide();return;}
    this.arc.update(r.x+r.w/2,r.y+7,this.cb.getTargetPoints(p),ready,getCardAccentHex(c));
  }
  private move(e:PointerEvent) {
    const g=this.drag;
    if(!g||g.id!==e.pointerId||!this.state||!this.active)return;
    let dx=e.clientX-g.x;
    const dy=e.clientY-g.y;
    if(Math.hypot(dx,dy)<8 && !g.moved)return;
    g.moved=true;
    const up=Math.min(80,window.innerHeight*.132);
    if(!g.ready && Math.abs(dx)>18 && Math.abs(dy)<up*.45 && this.step>0) g.sweeping=true;
    if(g.sweeping) {
      const offset=clamp(Math.round(dx/this.step),-g.origin,this.state.hand.length-1-g.origin);
      const selected=this.state.hand[g.origin+offset].uid;
      if(selected!==g.uid) {
        this.releaseFace(g.uid);
        g.uid=selected;
        this.focus(g.uid,false);
      }
      dx-=offset*this.step;
    }
    const card=this.cards.get(g.uid)!;
    const ready=dy<-up && e.clientY>=0 && e.clientX>=0 && e.clientX<=innerWidth && previewCardPlay(this.state,g.uid).playable;
    if(ready&&!g.ready)this.cb.onCastReadySfx();
    g.ready=ready;
    g.velocity=g.velocity*.58+.42*(e.clientX-g.last)/Math.max(8,e.timeStamp-g.time);
    g.rotation=this.reduced?0:clamp(g.velocity*9+dx*.027,-18,18);
    g.time=e.timeStamp;
    g.last=e.clientX;
    this.container?.classList.toggle('has-cast-ready',ready);
    card.classList.add('dragging');
    card.classList.toggle('cast-ready',ready);
    card.style.setProperty('--drag-x',`${dx}px`);
    card.style.setProperty('--drag-y',`${dy}px`);
    card.style.setProperty('--drag-turn',`${g.rotation}deg`);
    this.trace(g.uid,ready);
  }
  private release(e:PointerEvent) {
    const g=this.drag;
    if(!g || g.id!==e.pointerId)return;
    if(g.moved||Math.hypot(e.clientX-g.x,e.clientY-g.y)>=8) this.move(e);
    const {uid,ready,moved,sweeping}=g;
    const p=this.state&&previewCardPlay(this.state,uid);
    if(p?.playable && (ready||(!moved&&this.armed===uid))) {
      const rect=this.getCardRect(uid);
      if(rect){this.play(uid,rect);return;}
    }
    this.finishDrag();
    if(!moved||sweeping) this.focus(uid,true); else this.cancel();
  }
  private releaseFace(uid:string) {
    const el=this.cards.get(uid);
    if(!el)return;
    el.classList.remove('dragging','cast-ready');
    for (const key of ['--drag-x','--drag-y','--drag-turn']) el.style.removeProperty(key);
  }
  private finishDrag() {
    if(!this.drag)return;
    this.releaseFace(this.drag.uid);
    this.container?.classList.remove('has-cast-ready');
    this.drag=undefined;
  }
  private play(uid:string,rect:CardFlightRect) {
    const c=this.state?.hand.find(x=>x.uid===uid);
    if(!c||!this.state||!this.active||this.flight)return;
    const p=previewCardPlay(this.state,uid);
    if(p.playable) this.cb.onCardFlightLaunch(c,rect,p,()=>this.cb.onPlayCard(uid));
  }
}
