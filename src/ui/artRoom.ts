import type { CardRenderItem, GlEngine } from '../render/glEngine';
import { portrait, type Entry } from './catalogue';
import { icon, seal } from './insignia';
import { cloud } from './ornament';
import { powerMark } from './powerDisplay';
import './artRoom.css';

type Hand = {x:number; y:number; id:number; dx:number; dy:number; at:number};
interface Controls {
  exit():void;
  flip():void;
  lighting():void;
  turn():void;
}

/** A temporary walk through the filtered shelf, with an independent cursor.
 * Browsing art must not replace a candidate, pinned card or pending purchase. */
export class ArtRoom {
  private cursor=0;
  private drag?:Hand;
  private started=performance.now();
  private direction=0;
  private ignoreClickUntil=0;
  private initialScroll:number[];
  private cards:Entry[];
  private offset=0;
  private yaw=0;
  private pitch=0;
  private prev=0;
  readonly initialFlip:boolean;
  readonly initialPixel:boolean;

  constructor(items:Entry[], id:string, flipped:boolean, pixel:boolean, main:HTMLElement) {
    this.initialScroll=['.folio','.reading'].map(key=>main.querySelector<HTMLElement>(key)?.scrollTop??0);
    this.initialFlip=flipped;
    this.initialPixel=pixel;
    this.cards=items;
    this.cursor=Math.max(0,items.findIndex(o=>o.id===id));
  }

  get current() { return this.cards[this.cursor]; }

  restore(root:HTMLElement) {
    ['.folio','.reading'].forEach((key,index)=>root.querySelector(key)?.scrollTo(0,this.initialScroll[index]));
    root.querySelector<HTMLElement>('[data-book=expand]')?.focus({preventScroll:true});
  }

  private at(direction:number) {
    return (this.cursor+this.cards.length+direction)%this.cards.length;
  }

  render(gl:GlEngine,pixel:boolean) {
    const item=this.current, single=this.cards.length===1;
    const neighbor=(step:number)=>{
      const next=this.cards[this.at(step)];
      return `<button class="neighbor ${step===1?'next':'previous'}" data-wind="${step}" aria-label="${step===1?'下一张':'上一张'} · ${next.name}"
        ${single?'hidden':''}>
        ${icon('back')}<span class="room-preview" style="--tier:${next.color}">${portrait(gl,next.kind,next.id,'relic',next.awakened)}</span>
        <span>${next.name}</span>
      </button>`;
    };
    return `<main class="workbench interactive art-room ${pixel?'original-colors':''}" style="--tier:${item.color}">
      <section class="room-label" aria-live="polite">
        <span class="room-scroll">${cloud}${item.subtitle}${cloud}</span>
        <div><h2 class="${item.name.length>4?'long':''}">${item.name}</h2>${seal(item.tier)}</div>
        <div>${powerMark(item.power)}<span>${item.where||(item.owned?'已拥有':'未解锁')}</span></div>
      </section>
      <button id="showpiece-slot" data-room="flip" aria-label="翻转卡面，可左右滑动换卡"></button>
      <div class="room-switch">
        ${neighbor(-1)}<span>${this.cursor+1} <i>/</i> ${this.cards.length}</span>${neighbor(1)}
      </div>
      <div class="room-keys">
        <button class="plain" data-room="flip">${icon('compare')} 翻面</button>
        <button class="plain" data-room="pixel" aria-pressed="${pixel}">${pixel?'开启光效':'原画鉴赏'}</button>
      </div>
      <button data-room="exit" class="quiet">${icon('close')} 返回</button>
    </main>`;
  }

  bind(main:HTMLElement, controls:Controls) {
    const stand=main.querySelector<HTMLButtonElement>('#showpiece-slot')!;
    const next=(direction:number)=>{
      if(this.cards.length<2)return;
      this.cursor=this.at(direction);
      this.direction=direction;
      this.offset=this.pitch=this.yaw=0;
      this.started=performance.now();
      controls.turn();
    };
    stand.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      this.ignoreClickUntil=0;
      this.drag={x:e.clientX,y:e.clientY,id:e.pointerId,dx:0,dy:0,at:e.timeStamp};
      stand.setPointerCapture(e.pointerId);
    };
    stand.onpointermove=e=>{
      if(this.drag?.id!==e.pointerId)return;
      this.drag.dx=e.clientX-this.drag.x;
      this.drag.dy=e.clientY-this.drag.y;
    };
    stand.onlostpointercapture=stand.onpointercancel=e=>{
      if(this.drag?.id===e.pointerId)this.drag=undefined;
    };
    stand.onpointerup=e=>{
      const d=this.drag;
      if(!d||d.id!==e.pointerId)return;
      this.drag=undefined;
      if(Math.hypot(d.dx,d.dy)>8)this.ignoreClickUntil=performance.now()+350;
      const travel=Math.abs(d.dx);
      if(travel<Math.abs(d.dy)*1.15)return;
      const fast=travel/Math.max(1,e.timeStamp-d.at)>.42;
      if(travel>Math.min(150,stand.clientWidth*.35)||(fast&&travel>38))next(d.dx<0?1:-1);
    };
    main.onclick=e=>{
      const button=(e.target as Element).closest('button');
      if(!button)return;
      if(button===stand && e.detail && performance.now()<this.ignoreClickUntil)return;
      if(button.dataset.wind)next(Number(button.dataset.wind));
      else switch(button.dataset.room) {
        case 'exit':controls.exit();break;
        case 'flip':controls.flip();break;
        case 'pixel':controls.lighting();break;
      }
    };
    main.onkeydown=e=>{
      if(e.altKey||e.ctrlKey||e.metaKey)return;
      if(e.key==='ArrowLeft'||e.key==='ArrowRight') {
        e.preventDefault();
        if(!e.repeat)next(e.key==='ArrowRight'?1:-1);
      }
    };
    if(!main.contains(document.activeElement))stand.focus({preventScroll:true});
  }

  // Only the WebGL card moves. Its native pigment, normal and foil masks stay registered.
  pose(card:CardRenderItem) {
    const now=performance.now();
    const damping=1-Math.exp(-Math.min(80,now-this.prev)*.027);
    this.prev=now;
    const u=Math.max(0,1-(now-this.started)/370);
    const tail=u*u*u;
    const x=(this.drag?.dx??0)/Math.max(80,card.w);
    const y=(this.drag?.dy??0)/Math.max(80,card.h);
    this.yaw+=(Math.tanh(x*3)*.52-this.yaw)*damping;
    this.pitch+=(-Math.tanh(y*4)*.44-this.pitch)*damping;
    this.offset+=(Math.tanh(x*1.3)*.22-this.offset)*damping;
    if(card.disableLighting)return;
    card.x+=card.w*(this.direction*tail*.45+this.offset);
    card.tiltX+=this.yaw-this.direction*tail*.52;
    card.tiltY+=this.pitch;
    card.roll+=this.yaw*.094+this.direction*tail*.09;
    const zoom=1-(this.direction ? .09 : .32)*tail;
    card.h*=zoom;
    card.w*=zoom;
  }
}
