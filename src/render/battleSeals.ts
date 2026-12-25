import type { SkillPulse } from '../types';
import { GOLD, IVORY, RED, TAU } from './battleBrush';
import { smooth, type ArenaProjection, type Point, type RGB } from './battleMotion';
import type { GlEngine } from './glEngine';

const JADE:RGB=[.13,1,.77];
const LAPIS:RGB=[.51,.57,1];
const STONES:RGB[]=[JADE,RED,IVORY,LAPIS,GOLD];
const lifetime: Record<SkillPulse['kind'],number>={
  bind:1.05,rescue:.82,vow:.42,pursuit:.33,gather:.53,release:.36,relay:.62,interrupt:.53,
};

type Seal=SkillPulse & {uid:string;from:Point;to:Point;size:number;age:number;onReveal?:()=>void};

// World-space strokes take the same pause, speed and projection as impacts.
// Keep just the latest impression on a marked enemy during a rapid combo.
export class BattleSeals {
  private live:Seal[]=[];
  clear(){this.live.length=0;}

  start(pulse:SkillPulse,uid:string,src:Point,dst:Point,size:number,onReveal?:()=>void) {
    const i=this.live.findIndex(v=>v.kind===pulse.kind && v.uid===uid);
    if(i!==-1)this.live.splice(i,1);
    if(this.live.length>=9)this.live.shift();
    this.live.push({...pulse,uid,from:{x:src.x,y:src.y},to:{x:dst.x,y:dst.y},size,age:onReveal?-.32:0,onReveal});
  }

  reflow(p:ArenaProjection) {
    for(const v of this.live) {
      v.from=p.point(v.from.x,v.from.y);
      v.to=p.point(v.to.x,v.to.y);
      v.size*=p.scale;
    }
  }

  update(dt:number) {
    for(let i=this.live.length-1;i>=0;i--) {
      const v=this.live[i];
      v.age+=dt;
      if(v.age>=lifetime[v.kind])this.live.splice(i,1);
      else if(v.age>=0 && v.onReveal){
        v.onReveal();
        v.onReveal=undefined;
      }
    }
  }

  draw(gl:GlEngine) {
    for(const v of this.live) {
      if(v.age<0)continue;
      const {kind,from,to,level,size:h}=v;
      const t=v.age/lifetime[kind], fade=1-smooth((t-.54)/.46);
      const x=to.x,y=to.y+h*.21;
      if(kind==='bind'||kind==='relay'||kind==='rescue') {
        const dx=x-from.x,dy=to.y-from.y,span=Math.hypot(dx,dy);
        const jade=kind!=='relay';
        if(span>h*.25) {
          const phase=Math.min(1,t*(kind==='rescue'?2:1.32));
          if(phase<1)gl.pushFxQuad(x-dx*.5,y-dy*.5,span,Math.min(h*.72,span*.6),
            [...(jade?JADE:LAPIS),.94],Math.atan2(dy,dx),63,phase,dx>=0?.56:-.56,true);
        }
        const q=smooth((t-(kind==='bind'?.21:0))/.48);
        const weight=kind==='rescue'?1.29:jade?1:.7;
        const radius=h*weight*(.12+.26*q+.11*t);
        const light=fade*smooth(q*4.7);
        if(light<=0)continue;
        // Five stones rise from the foot of the card. On a rescue they close
        // around the wound, leaving the face and the damage digits unobscured.
        const count=jade?5:3;
        for(let i=0;i<count;i++) {
          const a=i*TAU/count+q*1.25;
          const r=kind==='rescue'?h*.69*(1-.68*q):radius;
          const mark=h*(.126+.022*level)*weight;
          const px=x+Math.cos(a)*r,py=y+Math.sin(a)*r*.46-h*.18*q;
          gl.pushFxQuad(px,py,mark,mark*1.32,[...STONES[i],light],a+.7,64,t,i,false);
          gl.pushFxQuad(px,py,mark*2.6,mark*2.6,[...STONES[i],light*.54],0,1,0,4,true);
        }
        gl.pushFxQuad(x,y-h*.18*q,radius*2.62,radius*1.14,
          [...(jade?JADE:LAPIS),light*.87],0,2,q,4,true);
      } else if(kind==='pursuit') {
        const full=level===4;
        for(let i=0;i<level;i++) {
          const fresh=i===level-1;
          const angle=i*TAU/4-.51-t*.25;
          const r=h*(.37+(fresh?.11*(1-smooth(t*5)):0)+(full?.16*t:0));
          gl.pushFxQuad(x+r*Math.cos(angle),to.y+r*Math.sin(angle),h*(full?.57:.37),h*.125,
            [...(full?GOLD:RED),fade*(fresh||full?1:.68)],angle+1.22,65,fresh?t:.3,i,false);
        }
        if(full)gl.pushFxQuad(x,to.y,h*1.53,h*1.53,[...RED,fade*.56],0,2,t,5,true);
      } else if(kind==='vow'||kind==='interrupt') {
        const vow=kind==='vow';
        const gap=h*(vow?.33*(1-smooth(t*1.37)):.09+.31*t);
        for(const side of [-1,1]) {
          const px=x+side*gap,py=y-h*(vow?.38*t:.24-.22*t*t);
          gl.pushFxQuad(px,py,h*.84,h*.17,[...(vow?RED:LAPIS),fade],
            side*(vow?-1.21:.5+t),65,t,side,false);
          gl.pushFxQuad(px,py,h*.83,h*.09,[...(vow?RED:IVORY),fade*.95],
            side*(vow?-1.21:.5+t),1,0,4,true);
        }
      } else {
        // Gather at the hilt, fly apart on spending. One barb per charge.
        const flight=kind==='release'?smooth(t):1-smooth(t*1.42);
        for(let i=0;i<level;i++) {
          const a=(i-(level-1)/2)*.75;
          const r=h*(.16+.37*flight);
          const px=x+Math.sin(a)*r,py=y+Math.cos(a)*r-h*(kind==='release'?flight*.81:0);
          gl.pushFxQuad(px,py,h*.126,h*.24,[...GOLD,fade],-a,64,t,i,false);
          gl.pushFxQuad(px,py,h*.29,h*.53,[...GOLD,.59*fade],-a,1,0,4,true);
        }
      }
    }
  }
}
