import { DEITIES } from '../data/deities';
import { TREASURES } from '../data/treasures';
import { earnsDuoRefund, previewCardPlay } from '../engine/battleEngine';
import type { GlEngine } from '../render/glEngine';
import type { BattleState, CardPlayPreview, CombatCardInstance } from '../types';
import { fanPose, type BattleLayout } from './battleLayout';
import { CardTargetingArcOverlay,getCardAccentHex,getCardTierLabel,type CardFlightRect,type CardTargetPoint } from './cardFlight';
import { assetUrl } from '../assets';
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
// Each small painting is built once at 2x. It travels with the card as a single
// texture, so a changing tilt never rebuilds gradients, filters or clip paths.
const artAtlases = new Map<string,HTMLImageElement>();
const MAX_CARD_CACHE = 48;
const cardCanvasCache = new Map<string,{ canvas:HTMLCanvasElement; complete:boolean }>();

function atlas(path:string) {
  let image=artAtlases.get(path);
  if(!image) {
    image=new Image();
    image.decoding='async';
    image.src=assetUrl('./assets/'+path+'.png');
    void image.decode?.().catch(()=>{});
    artAtlases.set(path,image);
  }
  return image;
}

/** Pre-decode hand-card atlases off the critical battle-entry path so Frame 0
 * never hits a synchronous main-thread PNG decode inside drawImage(). */
export function warmHandAtlases(): Promise<void> {
  const names=['cards_atlas','treasures_atlas','props_atlas','card_back'];
  return Promise.all(names.map(name=>{
    const img=atlas(name);
    return img.decode ? img.decode().catch(()=>{}) : Promise.resolve();
  })).then(()=>{});
}

/** A trigram ring for formations, petals for a guardian and a bronze stand
 * for treasures. These small glyphs stay on the card at every light level. */
function dial(p:CanvasRenderingContext2D,c:CombatCardInstance,x:number,y:number,edge:number,accent:string) {
  const array=c.category==='array', relic=c.category==='treasure', guardian=c.category==='guardian';
  p.save();
  p.translate(x,y);
  const spokes=guardian?12:8;
  p.lineWidth=1.25;
  for(let i=0;i<spokes;i++) {
    p.rotate(Math.PI*2/spokes);
    p.fillStyle=i%2?'#fbe096b8':accent;
    if(array) {
      // Three rows encode the eight combinations of broken and whole lines.
      for(let bit=0;bit<3;bit++) {
        const sy=-61+bit*3.2;
        if(i&(1<<bit))p.fillRect(-8,sy,16,1.8);
        else {p.fillRect(-8,sy,6,1.8);p.fillRect(2,sy,6,1.8);}
      }
    } else {
      const s=guardian?11:5;
      p.beginPath();p.moveTo(0,-43);p.quadraticCurveTo(-s,-58,0,-66);p.quadraticCurveTo(s,-58,0,-43);
      p.fillStyle=accent+'55';p.fill();p.strokeStyle='#ffe79aa3';p.stroke();
    }
  }
  p.restore();
  if(!relic)return;
  const foot=edge-15;
  p.fillStyle='#04101b9c';p.beginPath();p.ellipse(x,foot,46,8,0,0,Math.PI*2);p.fill();
  for(let i=0;i<3;i++) {
    p.beginPath();p.ellipse(x,foot+4-i*3,43-i*3,6.5,0,0,Math.PI*2);
    p.strokeStyle=i===0?'#a26735':i===1?accent:'#fff3bc';p.stroke();
  }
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
  const hero=c.category==='deity', relic=c.category==='treasure';
  const source=atlas(hero?'cards_atlas':relic?'treasures_atlas':'props_atlas');
  const frame=hero?gl.cardFrames[c.artId]??gl.cardFrames[DEITIES[c.sourceId].artId]:
    relic?gl.treasureFrames[c.artId+'_icon']:gl.propFrames['prop_scroll_'+c.sourceId];
  const palette=hero?c.awakened?['#271730',getCardAccentHex(c)]:c.path==='martial'?['#501517','#ff972d']:['#12335c','#70c5ff']:
    c.category==='guardian'?['#34255c','#d4a1ff']:c.category==='array'?['#482329','#ffba50']:
    relic?['#29323e',getCardAccentHex(c)]:['#052f48','#81eaf6'];
  const w=160,h=compact?176:216, base=compact?125:151;
  const cacheKey=`${c.category}|${c.sourceId}|${c.artId}|${c.awakened?1:0}|${c.path??''}|${c.treasureTier??''}|${compact?1:0}|${doubleSlip?1:0}`;
  const cached=cardCanvasCache.get(cacheKey);
  const atlasReady=!!(frame && source.complete && source.naturalWidth);
  if (cached && (cached.complete || !atlasReady)) {
    cardCanvasCache.delete(cacheKey);
    cardCanvasCache.set(cacheKey,cached);
    if (!cached.canvas.isConnected) return cached.canvas;
    const clone=document.createElement('canvas');
    clone.className='hc-illustration';
    clone.width=w*2; clone.height=h*2;
    clone.setAttribute('aria-hidden','true');
    const cctx=clone.getContext('2d');
    if (cctx) cctx.drawImage(cached.canvas,0,0);
    return clone;
  }

  const surface=document.createElement('canvas');
  surface.className='hc-illustration';
  surface.width=w*2; surface.height=h*2;
  surface.setAttribute('aria-hidden','true');
  const p=surface.getContext('2d');
  if (!p) return surface;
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
  const gold=vertical(0,h,'#fff4ae','#c77c29','#ffda72','#8f4316','#ffdf8a','#a45920','#ffec92');
  const rail=horizontal(2,w-2,'#9a4b18','#ffdc7a','#ba6a22','#fff2a5','#a85216','#ffdd7b','#985121');
  const draw=()=>{
    p.setTransform(2,0,0,2,0,0);
    p.clearRect(0,0,w,h);
    let seed=197;
    for(const letter of c.sourceId) seed=(Math.imul(seed,31)+letter.charCodeAt(0))>>>0;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    p.fillStyle=deep; p.fillRect(0,0,w,h);
    p.fillStyle=vertical(0,base,'#081124',palette[0],'#152432');
    p.fillRect(4,4,w-8,base);
    const x=compact?85:doubleSlip?103:92,y=compact?65:78;
    const glow=p.createRadialGradient(x,y,0,x,y,98);
    glow.addColorStop(0,palette[1]);glow.addColorStop(.55,palette[1]+'5c');glow.addColorStop(1,palette[0]+'00');
    p.fillStyle=glow;p.fillRect(5,5,w-10,base-3);
    // Star fields, a gilt lunar dial and three crags of torn ink.
    for(let i=0;i<90;i++){
      const a=8+Math.floor(rand()*143),b=10+Math.floor(rand()*(base-28));
      p.fillStyle=i%4?'#ffeebb8c':bright;p.fillRect(a,b,1,1);
      if(i%19===0){p.fillRect(a-2,b,5,1);p.fillRect(a,b-2,1,5);}
    }
    p.lineWidth=.7;
    for(const r of [46,49,57,60]) circle(x,y,r,undefined,'#ffdf8f81');
    for(let i=0;i<48;i++) {
      const a=i*Math.PI/24,ca=Math.cos(a),sa=Math.sin(a),r=i%6?52:49;
      p.strokeStyle=i%6?'#ffdf8f88':bright;p.beginPath();p.moveTo(x+r*ca,y+r*sa);
      p.lineTo(x+57*ca,y+57*sa);p.stroke();
    }
    for(let level=0;level<3;level++){
      let height=0;
      for(let a=5;a<155;a+=2){
        height=height*.91+(rand()-.49)*7;
        const b=Math.round(base-29+level*10-23*Math.abs(Math.sin(a*.046+level))+height);
        p.fillStyle=['#4a578a74','#17243baa','#09192ddb'][level];p.fillRect(a,b,2,base+4-b);
        p.fillStyle='#ffe2ac6b';p.fillRect(a,b,2,1);
      }
    }
    if(!hero) {
      p.save();
      p.beginPath();p.rect(5,5,w-10,base-1);p.clip();
      dial(p,c,x,y,base,palette[1]);
      p.restore();
    }
    const ready=!!(frame && source.complete && source.naturalWidth);
    if(ready){
      p.save();
      p.beginPath();p.rect(5,5,w-10,base-1);p.clip();
      p.imageSmoothingEnabled=false;
      if(hero) {
        // The original portrait is untouched. A broad crop keeps the face clear
        // of the cost stone, including on short landscape screens.
        p.drawImage(source,frame.x,frame.y,frame.w,frame.h,5,5,150,175);
      } else {
        const size=compact?102:doubleSlip?98:113;
        p.drawImage(source,frame.x,frame.y,frame.w,frame.h,Math.round(x-size/2),Math.round(y-size/2),size,size);
      }
      p.restore();
    }
    // Ink bank and the lacquered inset carrying the live skill name.
    p.fillStyle=vertical(base-23,base+12,'#08151a00','#05151add','#06151b');
    p.fillRect(4,base-23,w-8,38);
    p.fillStyle=vertical(base+2,h-3,'#153439','#0a2026','#05161a','#103236');
    p.fillRect(4,base+3,w-8,h-base-6);
    p.fillStyle=palette[1]+'24';p.fillRect(5,base+3,w-10,compact?41:36);
    p.fillStyle=rail;p.fillRect(5,base+2,w-10,1.5);
    if(!compact)p.fillRect(12,h-31,w-24,.7);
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
    gild(p,w,h,base,c);
    // The source is printed on a hanging slip, below a translucent jade inlay.
    if(!compact) {
      const edge=doubleSlip?54:35;
      const middle=(11+edge)*.5;
      p.beginPath();p.moveTo(11,37);p.lineTo(edge,37);p.lineTo(edge,139);
      p.lineTo(middle,146);p.lineTo(11,139);p.closePath();
      p.fillStyle=horizontal(11,edge,'#b46629','#ffde8e','#fff1b1','#e3a957','#b55f28');
      p.fill();p.strokeStyle=copper;p.lineWidth=1.8;p.stroke();
      p.lineWidth=.7;p.strokeStyle='#a76031';p.strokeRect(13.6,41,edge-16.2,95);
      p.fillStyle='#ae2f20';p.fillRect(middle-2,137,4,4);
    }
    const radius=compact?22:20;
    p.lineWidth=1;
    circle(23,24,radius+1,deep,copper);
    circle(23,23,radius,vertical(3,43,bright,'#cc721f','#72411a','#ffca59'),bright);
    const jade=p.createRadialGradient(16,10,1,25,24,19);
    jade.addColorStop(0,'#87feff');jade.addColorStop(.39,'#1b989b');jade.addColorStop(.83,'#03455b');jade.addColorStop(1,'#07182b');
    circle(23,23,radius-3,jade,'#3a210e');
    p.strokeStyle='#94f9e4';p.lineWidth=1.5;
    p.beginPath();p.arc(23,23,radius-5,Math.PI*1.09,Math.PI*1.59);p.stroke();
    p.fillStyle='#f0ffff';p.fillRect(13,12,3,2);
    if (cardCanvasCache.size>=MAX_CARD_CACHE && !cardCanvasCache.has(cacheKey)) {
      const oldest=cardCanvasCache.keys().next().value;
      if (oldest) cardCanvasCache.delete(oldest);
    }
    cardCanvasCache.set(cacheKey,{canvas:surface,complete:ready});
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
  face.style.setProperty('--accent',getCardAccentHex(c));
  face.style.setProperty('--name-factor',String(Math.min(.154,.89/skill.length)));
  face.style.setProperty('--letters',String(Math.max(1,skill.length)));
  face.innerHTML=`<b class="hc-cost">${c.cost}</b>
    <span class="hc-owner${doubleSlip?' double':''}">${doubleSlip?owner.slice(0,split)+'<br>'+owner.slice(split):owner}</span>
    <strong class="hc-name">${skill}</strong>
    <span class="hc-foot"><span>${kind==='treasure'||kind==='deity'?label:'秘卷'}</span><span class="hc-hint"></span></span>
    <span class="hc-seal">封存</span>
    <span class="hc-glare"></span>`;
  face.prepend(cardPainting(c,gl,compact,doubleSlip));
  return face;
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
  private deals=new Set<Animation>();
  private paused=false;
  private step=0;
  private arcRevision=0;

  constructor(private cb:HandFanCallbacks) {
    for(const name of ['cards_atlas','treasures_atlas','props_atlas','card_back']) atlas(name);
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
    document.addEventListener('visibilitychange',()=>this.setPaused(this.paused),opts);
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
    return !!(this.active && s&&!s.tuckUsedThisRound&&(s.drawPile.length||s.discardPile.length));
  }
  public hideTargetingArc(){ this.cancel(); }
  public reset() {
    this.cancel();
    for(const deal of this.deals)deal.cancel();
    this.deals.clear();
    this.paused=false;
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
    const width=host.clientWidth;
    const entries=hand.map((c,i)=>({c,i,...fanPose(hand.length,i,board,width)}));
    this.step=entries[0].step;
    // A tall tablet may overlap a four-card opening more than seven cards
    // on a desktop. Lay out against the exposed spine, not the card count.
    host.classList.toggle('dense',hand.length>1 && this.step<Math.max(55,board.handW*.71));
    host.classList.toggle('overlapped',hand.length>1 && this.step<board.handW*.98);
    host.style.setProperty('--fan-step',`${this.step}px`);
    const newcomers=entries.filter(e=>!this.shown.has(e.c.uid));
    const origin=document.getElementById('btn-open-draw-pile')?.getBoundingClientRect();
    const from=origin ? {x:origin.left+origin.width/2-window.innerWidth/2,
      y:origin.top+origin.height/2-(window.innerHeight-board.fanHeight/2-(board.stack?54:10))}:null;
    for(const {c,i,offsetX,arcY,deg} of entries) {
      const p=previewCardPlay(s,c.uid);
      let el=this.cards.get(c.uid);
      if(!el) {
        el=this.make(c);
        this.cards.set(c.uid,el);
      }
      if (el.dataset.compact!==String(board.short)) {
        el.dataset.compact=String(board.short);
        el.replaceChildren(cardFace(c,gl,board.short));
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
      const refund=p.playable && earnsDuoRefund(s,c);
      el.classList.toggle('refund',refund);
      el.classList.toggle('is-flying-out',this.flight===c.uid);
      el.querySelector('.hc-cost')!.classList.toggle('lack',s.spirit<c.cost);
      el.querySelector('.hc-hint')!.textContent=c.sealed?'封存':!p.playable?(s.spirit<c.cost?'缺灵':'不可用'):refund?'返灵':c.reusable?'循环':'消耗';
      const source=c.category==='treasure'?TREASURES[c.sourceId].name+' · ':'';
      el.setAttribute('aria-label',`${source}${c.name} · ${c.cost} 灵力 · ${refund?'共鸣返还 1 灵力 · ':''}${p.playable?c.desc:p.reason}`);
      if(this.shown.has(c.uid))continue;
      this.shown.add(c.uid);
      if(from && !this.reduced && speed<3) {
        const at=newcomers.findIndex(e=>e.c.uid===c.uid);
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
    };
    el.onpointerleave=()=>{
      el.style.removeProperty('--lean');el.style.removeProperty('--bend');el.style.removeProperty('--glint');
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
