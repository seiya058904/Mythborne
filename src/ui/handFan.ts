import { DEITIES } from '../data/deities';
import { scrollIcon, sprite } from './ornament';
import { TREASURES } from '../data/treasures';
import { earnsDuoRefund, previewCardPlay } from '../engine/battleEngine';
import { drawableCount, HAND_LIMIT, PLAYS_PER_ROUND } from '../engine/handRules';
import type { GlEngine } from '../render/glEngine';
import type { BattleState, CardPlayPreview, CombatCardInstance } from '../types';
import { fanPose, type BattleLayout } from './battleLayout';
import { CardTargetingArcOverlay,getCardAccentHex,getCardTierLabel,type CardFlightRect,type CardTargetPoint } from './cardFlight';
import { printedImage } from '../assets';
import grounds from './cardGrounds.json';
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
  ready:boolean; moved:boolean; sweeping:boolean; rotation:number; origin:number; capture:HTMLButtonElement;
};
const clamp=(x:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,x));
/** The arena may still report the larger pre-rotation width. Keep four
 * painted faces and hit targets inside the actual dock, even while arming. */
export function fitHandToHost(board:BattleLayout,width:number):BattleLayout {
  if(width<=0)return board;
  const {step}=fanPose(HAND_LIMIT,0,board,width);
  const handW=Math.max(1,Math.round(step-5));
  if(handW>=board.handW)return board;
  return {...board,handW,fanHeight:Math.round(board.fanHeight*handW/board.handW)};
}
// The frame is built once at 2x. Moving portraits sit behind its transparent
// window, so a changing pose never rebuilds gradients, filters or clip paths.
const handAtlases=['cards_atlas','cards_prime_atlas','treasures_atlas','props_atlas','card_back'];
const MAX_CARD_CACHE = 48;
const cardCanvasCache = new Map<string,HTMLCanvasElement>();
const frameBaseCache = new Map<string,HTMLCanvasElement>();

// A cached painting can outlive its button. Release the parent chain when
// retiring a face, otherwise a single reused canvas can pin an entire arena.
function releasePainting(card: HTMLButtonElement) {
  card.querySelector('canvas.hc-illustration')?.remove();
}

function atlas(path:string) {
  return printedImage('./assets/'+path+'.png');
}

/** Paint the reusable gilt border, jade tablet, hanging slip and spirit orb
 * once per (compact, doubleSlip, hero, ink) tuple so Frame 0 draws each card
 * with a single drawImage() instead of ~80 Canvas2D path/gradient ops x4. */
function cardFrameTemplate(compact:boolean,doubleSlip:boolean,hero:boolean,ink:string):HTMLCanvasElement {
  const key=`${compact?1:0}|${doubleSlip?1:0}|${hero?1:0}|${ink}`;
  const cached=frameBaseCache.get(key);
  if(cached)return cached;
  const w=160,h=compact?176:216,base=compact?125:151;
  const canvas=document.createElement('canvas');
  canvas.width=w*2; canvas.height=h*2;
  const p=canvas.getContext('2d',{willReadFrequently:true});
  if(!p)return canvas;
  const horizontal=(left:number,right:number,...colors:string[])=>{
    const g=p.createLinearGradient(left,0,right,0);
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
    return g;
  };
  const vertical=(top:number,bottom:number,...colors:string[])=>{
    const g=p.createLinearGradient(0,top,0,bottom);
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
    return g;
  };
  const circle=(x:number,y:number,r:number,fill?:string|CanvasGradient,edge?:string|CanvasGradient)=>{
    p.beginPath();
    p.arc(x,y,r,0,Math.PI*2);
    if(fill){p.fillStyle=fill;p.fill();}
    if(edge){p.strokeStyle=edge;p.stroke();}
  };
  const copper='#744023', bright='#fff1aa', deep='#250e08';
  const gold=vertical(0,h,'#ffeeb9','#a16b32','#e6c075','#9e662d','#ffde93');
  const rail=horizontal(2,w-2,'#9a612d','#dfb86a','#ffebac','#dfb86a','#9a612d');
  p.setTransform(2,0,0,2,0,0);
  if(hero){
    p.fillStyle=deep; p.fillRect(0,0,w,h);
    p.fillStyle='#091a27'; p.fillRect(4,4,w-8,base);
    p.clearRect(5,5,w-10,base-1);
  }
  // A shared jade tablet separates the title from the tier-coloured scene.
  p.fillStyle=vertical(base-18,base+8,ink+'00',ink+'b0',ink);
  p.fillRect(4,base-18,w-8,25);
  p.fillStyle=vertical(base+2,h-3,'#145246','#083a32','#052824','#031817');
  p.fillRect(4,base+3,w-8,h-base-6);
  p.fillStyle=horizontal(5,w-5,'#001812a8','#13473300','#ffffd309','#13473300','#001812a8');
  p.fillRect(5,base+3,w-10,h-base-8);
  p.fillStyle=rail;p.fillRect(5,base+2,w-10,1.5);
  if(!compact) {
    p.fillStyle='#031c19';p.fillRect(6,h-32,w-12,26);
    p.fillStyle=horizontal(8,w-8,'#ca965400','#f0d99aaf','#f6e6b8bf','#f0d99aaf','#ca965400');
    p.fillRect(8,h-32,w-16,1.2);
  }
  // Bevelled gilt borders and mirrored stepped key patterns.
  p.lineWidth=2.1;p.strokeStyle=gold;p.strokeRect(2.7,2.7,w-5.4,h-5.4);
  p.lineWidth=.9;p.strokeStyle='#ffdd88';p.strokeRect(5,5,w-10,h-10);
  for(let side=0;side<2;side++) {
    p.save();p.translate(side?w:0,0);p.scale(side?-1:1,1);
    for(let lower=0;lower<2;lower++) {
      p.save();p.translate(0,lower?h:0);p.scale(1,lower?-1:1);
      p.beginPath();p.moveTo(4,27);p.lineTo(4,15);p.lineTo(15,15);p.lineTo(15,4);p.lineTo(28,4);
      p.moveTo(8,19);p.lineTo(19,19);p.lineTo(19,9);p.lineTo(24,9);
      p.moveTo(4,10);p.lineTo(10,10);p.lineTo(10,4);
      p.strokeStyle=deep;p.lineWidth=4;p.stroke();
      p.strokeStyle=bright;p.lineWidth=1.8;p.stroke();
      p.restore();
    }
    p.restore();
  }
  // The source is printed on a hanging slip, below a translucent jade inlay.
  if(!compact) {
    const edge=doubleSlip?54:35;
    const middle=(11+edge)*.5;
    p.beginPath();p.moveTo(11,37);p.lineTo(edge,37);p.lineTo(edge,139);
    p.lineTo(middle,146);p.lineTo(11,139);p.closePath();
    p.fillStyle=horizontal(11,edge,'#8e5728','#e7bb78','#ffebae','#e6ba75','#95602c');
    p.fill();p.strokeStyle=copper;p.lineWidth=1.8;p.stroke();
    p.lineWidth=.7;p.strokeStyle='#a76031';p.strokeRect(13.6,41,edge-16.2,95);
    p.fillStyle='#ae2f20';p.fillRect(middle-2,137,4,4);
  }
  const radius=compact?22:20;
  p.lineWidth=1;
  circle(23,24,radius+1,deep,copper);
  circle(23,23,radius,vertical(3,43,bright,'#cc721f','#72411a','#ffca59'),bright);
  const jade=p.createRadialGradient(16,10,1,25,24,19);
  jade.addColorStop(0,'#adfef0');jade.addColorStop(.37,'#057c79');jade.addColorStop(.77,'#01393e');jade.addColorStop(1,'#07182b');
  circle(23,23,radius-3,jade,'#3a210e');
  p.strokeStyle='#94f9e4';p.lineWidth=1.5;
  p.beginPath();p.arc(23,23,radius-5,Math.PI*1.09,Math.PI*1.59);p.stroke();
  p.fillStyle='#f0ffff';p.fillRect(13,12,3,2);
  frameBaseCache.set(key,canvas);
  return canvas;
}

/** Pre-paint base hand-card frames off the battle-entry path. */
export function warmCardFrames(compact:boolean):void {
  if(typeof document==='undefined')return;
  cardFrameTemplate(compact,false,true,'#103236');
  if(!compact)cardFrameTemplate(false,true,true,'#103236');
}

/** Pre-decode hand-card atlases off the critical battle-entry path so Frame 0
 * never hits a synchronous main-thread PNG decode inside drawImage(). */
export function warmHandAtlases(): Promise<void> {
  return Promise.all(handAtlases.map(name=>{
    const img=atlas(name);
    return img.decode ? img.decode().catch(()=>{}) : Promise.resolve();
  })).then(()=>{});
}


/** Chased edges around the printed artwork. Paint once so that lifting a card
 * never starts a filter or re-rasterizes its portrait. */
function gild(p:CanvasRenderingContext2D,w:number,h:number,base:number,c:CombatCardInstance) {
  const tint=getCardAccentHex(c), hasHalo=c.awakened||c.treasureTier==='supreme'||c.treasureTier==='chaos';
  const copper='#4f250e',ivory='#ffefaa';
  const gem=(x:number,y:number,r:number)=>{
    p.beginPath();p.moveTo(x,y-r);p.lineTo(x+r,y);p.lineTo(x,y+r);p.lineTo(x-r,y);p.closePath();
    p.strokeStyle=copper;p.lineWidth=3.5;p.stroke();
    p.strokeStyle=ivory;p.lineWidth=1.5;p.stroke();p.fillStyle=tint;p.fill();
    p.beginPath();p.moveTo(x,y-r+1);p.lineTo(x+1,y);p.lineTo(x-r+1,y);p.fillStyle='#fff9de';p.fill();
    p.beginPath();p.moveTo(x+r-1,y);p.lineTo(x,y+r-1);p.lineTo(x,y);p.fillStyle='#270d1975';p.fill();
  };
  p.save();
  p.fillStyle='#221103c7';p.fillRect(5,4,w-10,4);
  p.fillStyle='#ffefcc';p.fillRect(7,5,w-14,1.3);
  p.fillStyle=tint;p.fillRect(6,base+4,w-12,.9);
  p.fillStyle='#090b11';p.fillRect(6,h-7,w-12,2);
  for(const sign of [-1,1]){
    p.save();p.translate(w/2,0);p.scale(sign,1);
    p.beginPath();p.moveTo(0,2);p.lineTo(37,2);p.lineTo(33,7);p.lineTo(22,7);p.lineTo(18,11);
    p.lineTo(10,11);p.lineTo(0,16);p.closePath();
    p.fillStyle=copper;p.fill();p.lineWidth=1;p.strokeStyle='#ffe486';p.stroke();
    p.beginPath();p.moveTo(3,9);p.lineTo(12,5);p.lineTo(26,5);
    p.lineWidth=2.6;p.strokeStyle='#c98432';p.stroke();
    p.beginPath();p.moveTo(3,8);p.lineTo(12,4);p.lineTo(26,4);p.lineWidth=1.2;p.strokeStyle=ivory;p.stroke();
    p.fillStyle=tint;p.fillRect(14,7,4,1.8);
    if(hasHalo) {
      p.fillStyle='#fff9b7';p.fillRect(29,4,8,1.5);
      p.fillStyle=tint;p.fillRect(39,4,11,1.5);
    }
    p.restore();
  }
  gem(w/2,8,hasHalo?7.8:5.4);
  if(hasHalo) {
    gem(5,base,4.7);
    gem(w-5,base,4.7);
  }
  p.restore();
}

function cardPainting(c:CombatCardInstance,gl:GlEngine,compact:boolean,doubleSlip:boolean) {
  const hero=c.category==='deity';
  const portrait=hero ? gl.cardFrames[c.artId]??gl.cardFrames[DEITIES[c.sourceId].artId] : undefined;
  const source=atlas(hero?(portrait?.sheet??'cards')+'_atlas':'treasures_atlas');
  const ground=c.category==='deity'?null:grounds.scenes[c.category==='treasure'?TREASURES[c.sourceId].tier:c.category];
  const frame=ground??portrait;
  const w=160,h=compact?176:216, base=compact?125:151;
  const cacheKey=`${c.category}|${c.sourceId}|${c.artId}|${c.awakened?1:0}|${c.path??''}|${c.treasureTier??''}|${compact?1:0}|${doubleSlip?1:0}`;
  const cached=cardCanvasCache.get(cacheKey);
  if (cached) {
    cardCanvasCache.delete(cacheKey);
    cardCanvasCache.set(cacheKey,cached);
    if (!cached.isConnected) return cached;
    const clone=document.createElement('canvas');
    clone.className='hc-illustration';
    clone.width=w*2; clone.height=h*2;
    clone.setAttribute('aria-hidden','true');
    const cctx=clone.getContext('2d',{willReadFrequently:true});
    if (cctx) cctx.drawImage(cached,0,0);
    return clone;
  }

  const surface=document.createElement('canvas');
  surface.className='hc-illustration';
  surface.width=w*2; surface.height=h*2;
  surface.setAttribute('aria-hidden','true');
  // A small static backing canvas is painted once and copied on card
  // flights. Keep these gradients off the first WebGL frame's GPU queue.
  const p=surface.getContext('2d',{willReadFrequently:true});
  if (!p) return surface;
  const ink=ground?.ink??'#103236';
  const draw=()=>{
    p.setTransform(2,0,0,2,0,0);
    p.clearRect(0,0,w,h);
    const ready=!!(frame && source.complete && source.naturalWidth);
    if(!hero){
      p.fillStyle='#250e08'; p.fillRect(0,0,w,h);
      p.fillStyle=ground?.ink??'#091a27'; p.fillRect(4,4,w-8,base);
      if(ready){
        p.save();
        p.beginPath(); p.rect(5,5,w-10,base-1); p.clip();
        p.imageSmoothingEnabled=false;
        p.drawImage(source,frame.x,frame.y,frame.w,frame.h,5,5,150,base);
        p.restore();
      }
    }
    const tmpl=cardFrameTemplate(compact,doubleSlip,hero,ink);
    p.setTransform(1,0,0,1,0,0);
    p.drawImage(tmpl,0,0);
    p.setTransform(2,0,0,2,0,0);
    gild(p,w,h,base,c);
    // An unfinished canvas clone cannot receive the source's load event.
    if (!ready) return;
    if (cardCanvasCache.size>=MAX_CARD_CACHE && !cardCanvasCache.has(cacheKey)) {
      const oldest=cardCanvasCache.keys().next().value;
      if (oldest) cardCanvasCache.delete(oldest);
    }
    cardCanvasCache.set(cacheKey,surface);
  };
  draw();
  if (!source.complete) source.addEventListener('load',draw,{once:true});
  return surface;
}

function cardFace(c:CombatCardInstance,gl:GlEngine,compact:boolean) {
  const kind=c.category;
  const label=kind==='treasure'?getCardTierLabel(c):kind==='deity'?(c.awakened?'证道':'专属'):kind==='array'?'阵法':kind==='guardian'?'护法':'神通';
  const owner=kind==='deity'?DEITIES[c.sourceId].name:kind==='treasure'?TREASURES[c.sourceId].name:label;
  const doubleSlip=!compact&&owner.length>4;
  const split=Math.floor(owner.length/2);
  const skill=kind==='deity'?DEITIES[c.sourceId].exclusive.skill.name.split('·')[0]:c.name;
  const face=document.createElement('span');
  face.className='hc-paint'+(compact?' hc-compact':'');
  face.classList.toggle('hc-celestial',!!c.awakened||c.treasureTier==='supreme'||c.treasureTier==='chaos');
  if (kind==='deity') face.dataset.grade=String(DEITIES[c.sourceId].rarity);
  face.style.setProperty('--accent',getCardAccentHex(c));
  face.style.setProperty('--name-factor',String(Math.min(.165,.84/skill.length)));
  face.style.setProperty('--letters',String(Math.max(1,skill.length)));
  face.innerHTML=`<b class="hc-cost">${c.cost}</b>
    <span class="hc-owner${doubleSlip?' double':''}">${doubleSlip?owner.slice(0,split)+'<br>'+owner.slice(split):owner}</span>
    <strong class="hc-name">${skill}</strong>
    <span class="hc-foot"><span>${kind==='treasure'||kind==='deity'?label:'秘卷'}</span><span class="hc-hint"></span></span>
    <span class="hc-seal">封存</span>
    <span class="hc-glare"></span>`;
  const rail=cardPainting(c,gl,compact,doubleSlip);
  face.prepend(rail);
  if(kind==='deity'){
    // The flight clone copies the first canvas (the frame). The CSS
    // portrait remains visible on the clone, at rest and before first ink.
    const art=gl.cardFrames[c.artId]?c.artId:DEITIES[c.sourceId].artId;
    const window=document.createElement('i');
    window.className='hc-portrait';
    window.style.cssText=sprite(gl.cardFrames[art],'cards');
    window.setAttribute('aria-hidden','true');
    const canvas=window.appendChild(document.createElement('canvas'));
    canvas.width=canvas.height=0;
    canvas.dataset.portrait=art;
    rail.after(window);
  }
  // The exposed part of a narrow fan changes on hover and as cards leave
  // the hand. Keep the cutout separate so the entire blade fits in it.
  if(kind!=='deity') {
    const relic=kind==='treasure';
    const {frame,rim}=relic?{frame:gl.treasureFrames[c.artId+'_icon'],rim:''}:scrollIcon(c.sourceId,gl.propFrames);
    if(!frame)return face;
    const {u0,u1,v0,v1}=frame;
    const w=u1-u0,h=v1-v0;
    face.dataset.ground=relic?TREASURES[c.sourceId].tier:kind;
    const art=document.createElement('i');
    art.className='hc-relic'+(doubleSlip?' wide-slip':'');
    art.setAttribute('aria-hidden','true');
    if(rim)art.innerHTML=rim;
    art.style.background=`url("${atlas(relic?'treasures_atlas':'props_atlas').src}") ${100*u0/(1-w)}% ${100*v0/(1-h)}% / ${100/w}% ${100/h}% no-repeat`;
    face.firstElementChild!.after(art);
  }
  return face;
}

/** Each card has a stable hit area. Its painted face can lean and lift without
 * changing the hit test for the mouse or neighbours. One pointer owns a drag. */
export class HandFanController {
  private container?:HTMLElement;
  private skirmish?:HTMLElement|null;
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
  private deals=new Set<Animation>();
  private paused=false;
  private dock?: { board:BattleLayout; width:number };
  private dockObserver?: ResizeObserver;
  private step=0;
  private arcRevision=0;

  constructor(private cb:HandFanCallbacks) {
    for(const name of handAtlases) atlas(name);
    const opts={signal:this.bindings.signal};
    window.addEventListener('pointerdown',e=>{
      if(this.armed && !this.drag && !(e.target as Element)?.closest('.hand-card,.card-preview-callout')) this.cancel();
    },opts);
    window.addEventListener('pointermove',e=>this.move(e),opts);
    window.addEventListener('pointerup',e=>this.release(e),opts);
    window.addEventListener('pointercancel',e=>{ if(this.drag?.id===e.pointerId)this.cancel(); },opts);
    document.addEventListener('lostpointercapture',e=>{
      if(this.drag?.id===e.pointerId && this.drag.capture===e.target)this.cancel();
    },{...opts,capture:true});
    // An armed card's targeting arc also belongs to the previous viewport.
    window.addEventListener('resize',()=>{ if(this.drag || this.armed)this.cancel(); },opts);
    window.addEventListener('keydown',e=>{
      if(e.key==='Escape' && this.active && (this.armed||this.drag)) this.cancel();
    },opts);
    window.addEventListener('blur',()=>this.cancel(),opts);
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden)this.cancel();
      this.setPaused(this.paused);
    },opts);
  }
  public dispose() {
    this.bindings.abort();
    this.reset();
    this.arc.dispose();
  }
  public setReducedMotion(enabled:boolean) {
    this.reduced=enabled;
    this.arc.setReducedMotion(enabled);
    if(enabled)for(const deal of this.deals) if(deal.playState!=='idle')deal.finish();
  }
  public setPaused(paused:boolean) {
    // A modal freezes the battle clock. WAAPI animations use the document
    // timeline, so freeze the matching card backs and highlights explicitly.
    this.paused=paused;
    for(const deal of this.deals) {
      if(paused||document.hidden) {
        if(deal.playState==='running')deal.pause();
      } else if(deal.playState==='paused') deal.play();
    }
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
    return !!(this.active && s && !s.tuckUsedThisRound && drawableCount(s));
  }
  public hideTargetingArc(){ this.cancel(); }
  public reset() {
    this.cancel();
    this.arc.detach();
    for(const deal of this.deals)deal.cancel();
    this.deals.clear();
    this.paused=false;
    this.shown.clear();
    for(const el of this.cards.values()) releasePainting(el);
    this.cards.clear();
    this.flight=null;
    this.active=false;
    this.skirmish?.classList.remove('has-cast-ready');
    this.dockObserver?.disconnect();
    this.dockObserver=undefined;
    this.container=undefined;
    this.dock=undefined;
    this.skirmish=undefined;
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
      this.skirmish=host.closest<HTMLElement>('.skirmish');
      if (typeof ResizeObserver!=='undefined') {
        this.dockObserver=new ResizeObserver(entries=>{
          const w=entries[0]?.contentRect.width;
          if(w && this.dock && Math.abs(this.dock.width-w)>1) this.dock.width=Math.round(w);
        });
        this.dockObserver.observe(host);
      }
    }
    this.state=s;
    this.active=!busy && !auto && s.phase==='player_planning';
    if(!this.active && (this.drag || this.hover || this.armed)) this.cancel();
    const inert=!this.active || !!this.flight;
    if(host.inert!==inert)host.inert=inert;
    // During a round the engine has already drawn the future hand. Keep the
    // previous set completely inert until the draw event has finished.
    if(busy) return;
    const hand=s.hand;
    const gone=[...this.cards].filter(([id])=>!hand.some(c=>c.uid===id));
    for(const [id,el] of gone) {
      this.cards.delete(id);
      this.shown.delete(id);
      releasePainting(el);
      el.remove();
    }
    if(gone.length)gl.gallery.prune();
    const hint=host.querySelector<HTMLElement>('.hand-empty-hint');
    if(!hand.length && !auto) {
      const empty=hint??document.createElement('div');
      const title=s.drawPile.length||s.discardPile.length?'本轮已出完':'本场牌已用尽';
      if(!hint) {
        empty.className='hand-empty-hint';
        empty.innerHTML='<b></b><span>点击右侧「开始演武」</span>';
        host.append(empty);
      }
      if(empty.firstChild!.textContent!==title)empty.firstChild!.textContent=title;
      return;
    }
    hint?.remove();
    if(!hand.length)return;
    // Derive dock width and deal origin analytically from BattleLayout so Frame 0
    // avoids synchronous clientWidth / getBoundingClientRect layout flushes.
    // ResizeObserver reconciles any transient pre-rotation container mismatch asynchronously.
    if (this.dock?.board!==board) {
      const analyticalWidth = board.stack ? board.width : Math.max(0, Math.round(board.width - board.sides * 2));
      this.dock={board,width:analyticalWidth};
    }
    const width=this.dock.width;
    const fitted=fitHandToHost(board,width);
    const newcomers=hand.filter(card=>!this.shown.has(card.uid));
    // In the usual case inherit the live arena dimensions, including when
    // the round is resolving and render() is intentionally paused.
    host.style.setProperty('--fan-w',fitted===board?'':fitted.handW+'px');
    host.style.setProperty('--fan-h',fitted===board?'':fitted.fanHeight+'px');
    board=fitted;
    const entries=hand.map((c,i)=>({c,i,...fanPose(hand.length,i,board,width)}));
    this.step=entries[0].step;
    // Retain the compact fallback if the host is temporarily narrower during rotation.
    host.classList.toggle('dense',hand.length>1 && this.step<Math.max(55,board.handW*.71));
    host.classList.toggle('overlapped',hand.length>1 && this.step<board.handW*.98);
    host.style.setProperty('--fan-step',`${this.step}px`);
    const from=newcomers.length && !this.reduced && speed<3
      ? {
          x: (board.stack ? board.width * .34 : board.sides * .5) - board.width * .5,
          y: (board.height - (board.stack ? 24 : Math.min(28, board.dock * .22))) - (board.height - board.fanHeight * .5 - (board.stack ? 54 : 10)),
        }
      : null;
    let refreshPortraits=false;
    for(const {c,i,offsetX,arcY,deg} of entries) {
      const p=previewCardPlay(s,c.uid);
      let el=this.cards.get(c.uid);
      if(!el) {
        el=this.make(c);
        this.cards.set(c.uid,el);
      }
      if (el.dataset.compact!==String(board.short)) {
        if (el.firstChild) releasePainting(el);
        el.dataset.compact=String(board.short);
        el.replaceChildren(cardFace(c,gl,board.short));
        if(c.category==='deity')refreshPortraits=true;
      }
      if (host.children[i]!==el) host.insertBefore(el,host.children[i]||null);
      if(el.dataset.idx!==String(i))el.dataset.idx=String(i);
      el.style.setProperty('--fan-x',`${offsetX}px`);
      el.style.setProperty('--fan-y',`${arcY}px`);
      el.style.setProperty('--fan-rot',`${deg}deg`);
      el.style.setProperty('--z',String(10+i));
      el.classList.toggle('unplayable',!p.playable);
      el.classList.toggle('sealed',!!c.sealed);
      el.classList.toggle('playable',p.playable);
      el.classList.toggle('reusable',!!c.reusable);
      const refund=p.playable && earnsDuoRefund(s,c);
      el.classList.toggle('refund',refund);
      el.classList.toggle('is-flying-out',this.flight===c.uid);
      el.querySelector('.hc-cost')!.classList.toggle('lack',s.spirit<c.cost);
      const hint=el.querySelector('.hc-hint')!;
      const message=s.cardsPlayedThisRound>=PLAYS_PER_ROUND?'已满':!p.playable?(s.spirit<c.cost?'缺灵':'不可用'):refund?'返灵':c.reusable?'循环':'消耗';
      if(hint.textContent!==message)hint.textContent=message;
      const source=c.category==='treasure'?TREASURES[c.sourceId].name+' · ':'';
      el.setAttribute('aria-label',`${source}${c.name} · ${c.cost} 灵力 · ${refund?'共鸣返还 1 灵力 · ':''}${p.playable?c.desc:p.reason}`);
      if(this.shown.has(c.uid))continue;
      this.shown.add(c.uid);
      if(from && !this.reduced && speed<3) {
        const at=newcomers.findIndex(e=>e.uid===c.uid);
        // Flip at the thin edge. Sharing one clock with the back also keeps
        // the text readable throughout the landing, even on a narrow hand.
        const back=atlas('card_back').cloneNode() as HTMLImageElement;
        back.className='hc-back';
        back.alt='';
        const light=document.createElement('i');
        light.className='hc-polish';
        light.setAttribute('aria-hidden','true');
        const ribbon=light.appendChild(document.createElement('i'));
        el.append(back,light);
        const timing:KeyframeAnimationOptions={duration:462/speed,delay:at*61/speed,fill:'backwards'};
        const deal=el.animate([
          { opacity:0,transform:`translate(${from.x}px,${from.y}px) rotate(-26deg) scale(.27)`,offset:0 },
          { opacity:1,transform:`translate(${from.x*.74+offsetX*.26}px,${from.y*.7-board.fanHeight*.17}px) rotate(-19deg) scale(.52,.62)`,offset:.18 },
          { transform:`translate(${from.x*.43+offsetX*.57}px,${from.y*.34+arcY*.66-board.fanHeight*.27}px) rotate(-11deg) scale(.04,.88)`,offset:.39 },
          { transform:`translate(${from.x*.06+offsetX*.94}px,${arcY-board.fanHeight*.16}px) rotate(${deg-3}deg) scale(1.02)`,offset:.71,easing:'cubic-bezier(.25,.6,.42,1.46)' },
          { opacity:1,transform:`translate(${offsetX}px,${arcY}px) rotate(${deg}deg) scale(1)`,offset:1 },
        ],timing);
        const reverse=back.animate([{opacity:1,offset:0},{opacity:1,offset:.38},{opacity:0,offset:.4},{opacity:0,offset:1}],{...timing,fill:'both'});
        const polish=ribbon.animate([
          {opacity:0,transform:'translateX(-110%)',offset:0},
          {opacity:0,transform:'translateX(-110%)',offset:.42},
          {opacity:.76,transform:'translateX(11%)',offset:.68},
          {opacity:0,transform:'translateX(113%)',offset:1},
        ],timing);
        const group=[deal,reverse,polish];
        for(const animation of group) {
          this.deals.add(animation);
          if(this.paused||document.hidden)animation.pause();
        }
        deal.onfinish=deal.oncancel=()=>{
          for(const animation of group)this.deals.delete(animation);
          back.remove();
          light.remove();
        };
      }
    }
    if(refreshPortraits)gl.gallery.register(host);
    if(newcomers.length && speed<3) this.cb.onCardDealSfx(newcomers.length);
    this.arrange();
  }

  private make(c:CombatCardInstance) {
    const el=document.createElement('button'),uid=c.uid;
    el.className=`hand-card cat-${c.category}${c.treasureTier?' tier-'+c.treasureTier:''}`;
    el.dataset.cardUid=uid;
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
      el.style.setProperty('--glint',`${(x-.5)*55+(y-.5)*15}%`);
      el.style.setProperty('--spark-x',`${x*100}%`);
      el.style.setProperty('--spark-y',`${y*100}%`);
    };
    el.onpointerleave=()=>{
      el.style.removeProperty('--lean');el.style.removeProperty('--bend');el.style.removeProperty('--glint');
      el.style.removeProperty('--spark-x');el.style.removeProperty('--spark-y');
      if(this.hover===uid && !this.armed && !this.drag) this.cancel();
    };
    // The captured pointer owns the whole card gesture. On touch screens a
    // fast swipe can otherwise start a browser fling that eats the next tap
    // on an unrelated control, even when pointerdown was cancelled.
    el.addEventListener('touchstart', e => {
      if (this.drag?.capture === el && e.touches.length === 1 && e.cancelable) e.preventDefault();
    }, { passive: false });
    el.onpointerdown=e=>{
      if(!this.active||this.flight||this.drag||e.button!==0||!e.isPrimary)return;
      e.preventDefault();
      for(const a of el.getAnimations()) a.cancel();
      this.drag={uid,id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,time:e.timeStamp,velocity:0,
        rotation:0,ready:false,moved:false,sweeping:false,origin:Number(el.dataset.idx),capture:el};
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
    // Four complete faces already have gutters. Part the fan only in the
    // overlapping fallback, e.g. during a change in screen orientation.
    const at=selected && this.container?.classList.contains('overlapped')
      ? Number(this.cards.get(selected)?.dataset.idx) : -1;
    this.cards.forEach((el,uid)=>{
      const n=Number(el.dataset.idx)-at;
      const shift=at>=0 && !this.reduced ? Math.sign(n)*Math.max(0,Math.min(28,this.step*.33)-(Math.abs(n)-1)*8) : 0;
      el.style.setProperty('--part',`${shift}px`);
      el.classList.toggle('is-hovered',selected===uid);
      el.classList.toggle('click-armed',this.armed===uid);
      el.setAttribute('aria-pressed',String(this.armed===uid));
    });
  }
  private trace(uid:string,ready:boolean,preview?:CardPlayPreview) {
    if(!this.state)return;
    const p=preview??previewCardPlay(this.state,uid);
    if(!p.playable){this.arc.hide();return;}
    const r=this.getCardRect(uid);
    const c=this.state.hand.find(x=>x.uid===uid);
    if(!r||!c){this.arc.hide();return;}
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
    const preview=previewCardPlay(this.state,g.uid);
    const ready=dy<-up && e.clientY>=0 && e.clientX>=0 && e.clientX<=innerWidth && preview.playable;
    if(ready&&!g.ready)this.cb.onCastReadySfx();
    g.ready=ready;
    g.velocity=g.velocity*.58+.42*(e.clientX-g.last)/Math.max(8,e.timeStamp-g.time);
    g.rotation=this.reduced?0:clamp(g.velocity*6+dx*.018,-11,11);
    g.time=e.timeStamp;
    g.last=e.clientX;
    this.container?.classList.toggle('has-cast-ready',ready);
    this.skirmish?.classList.toggle('has-cast-ready',ready);
    card.classList.add('dragging');
    card.classList.toggle('cast-ready',ready);
    card.style.setProperty('--drag-x',`${dx}px`);
    card.style.setProperty('--drag-y',`${dy}px`);
    card.style.setProperty('--drag-turn',`${g.rotation}deg`);
    this.trace(g.uid,ready,preview);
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
    // A horizontal sweep changes the selected card, but the first button
    // owns capture until the gesture ends. Disarm before releasing it.
    const {capture,id,uid}=this.drag;
    this.drag=undefined;
    if(capture.hasPointerCapture(id))capture.releasePointerCapture(id);
    this.releaseFace(uid);
    this.container?.classList.remove('has-cast-ready');
    this.skirmish?.classList.remove('has-cast-ready');
  }
  private play(uid:string,rect:CardFlightRect) {
    const c=this.state?.hand.find(x=>x.uid===uid);
    if(!c||!this.state||!this.active||this.flight)return;
    const p=previewCardPlay(this.state,uid);
    if(p.playable) this.cb.onCardFlightLaunch(c,rect,p,()=>this.cb.onPlayCard(uid));
  }
}
