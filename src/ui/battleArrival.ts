import type { BattleLayout } from './battleLayout';
import type { BattleState, BattleUnit } from '../types';
import type { FxSystem } from '../render/fxSystem';
import type { SoundEngine } from '../audio/soundEngine';

const saturate=(x:number)=>Math.max(0,Math.min(1,x));
const smooth=(v:number)=>v*v*(3-2*v);
export const musterDuration=.73;
const landing=.355;
function delay(u:BattleUnit) {
  const front=u.team==='player'?u.slot<3:u.slot>=3;
  return (u.isBoss?.195:front?.074:0)+.038*Math.abs(1-u.slot%3);
}

/** Resolve on the presentation clock, independent of the battle RNG. Both the
 * HTML plate and the physical card see this same pose, including on resize. */
export function arrivalPose(u:BattleUnit,l:BattleLayout,time:number) {
  const t=time-delay(u);
  const side=u.team==='player'?-1:1;
  const p=saturate(t/landing), air=1-p;
  const late=air*air;
  const tail=smooth(saturate((musterDuration-time)/.095));
  const bounce=t>landing?Math.sin((t-landing)*34)*Math.exp(-(t-landing)*23)*tail:0;
  const arc=Math.sin(p*Math.PI);
  return {
    x:l.unitW*side*(l.split?1.52*late:.24*late),
    y:l.unitH*((l.split?-.52:-.75*side)*late-.25*arc-.045*bounce),
    scale:1+late*(l.split?.14:-.16)+.085*arc-.045*bounce,
    roll:-side*late*.28, tilt:air*.34, flip:side*late*2.14,
    opacity:smooth(saturate(t/.147)), plate:smooth(saturate((t-.19)/.26)),
    light:.75*Math.exp(-Math.abs(t-landing)*19)*tail
  };
}

export class BattleArrival {
  private elapsed=musterDuration;
  private stamp:HTMLElement|null=null;
  private host:HTMLElement|null=null;
  get active() { return this.elapsed<musterDuration; }
  pose(u:BattleUnit,l:BattleLayout) {
    return this.active ? arrivalPose(u,l,this.elapsed) : null;
  }
  begin(host:HTMLElement,enabled:boolean) {
    this.finish();
    if (!enabled) return;
    this.elapsed=0;
    this.host=host;
    host.classList.add('mustering');
    this.stamp=document.createElement('div');
    this.stamp.className='muster-seal';
    this.stamp.ariaHidden='true';
    this.stamp.innerHTML='<span>开战</span>';
    host.append(this.stamp);
  }
  finish() {
    this.host?.classList.remove('mustering');
    this.host=null;
    this.stamp?.remove();
    this.stamp=null;
    this.elapsed=musterDuration;
  }
  advance(dt:number,l:BattleLayout,s:BattleState,fx:FxSystem,sound:SoundEngine) {
    if(!this.active) return;
    const prev=this.elapsed, now=this.elapsed+=dt;
    if(now>=musterDuration) return this.finish();
    const scale=Math.min(1.48,Math.max(.48,l.unitH/135));
    if(this.stamp) {
      const p=saturate((now-.07)/.31),tail=saturate((now-.49)/.24);
      this.stamp.style.opacity=String(smooth(p)*(1-smooth(tail)));
      this.stamp.style.transform=`translate(-50%,-50%) rotate(-6deg) scale(${1+(1-p)**3*.94+.28*tail*tail})`;
    }
    if(prev<landing && now>=landing) sound.playWarDrum(.39);
    for(const u of s.units) {
      const touch=delay(u)+landing;
      if(prev>=touch || now<touch) continue;
      if(u.isBoss) sound.playWarDrum(.48);
      const {x,y}=l.coordinates(u.team,u.slot);
      const foot=y+l.unitH*(u.isBoss?.57:.49);
      const c:[number,number,number,number]=u.team==='player'?[.37,.96,1,.66]:[1,.47,.19,.6];
      fx.spawnRing(x,foot,l.unitW*.18,l.unitW*.94,c,.35,2.5*scale,false,true,.22);
      fx.spawnSparks(x,foot,u.isBoss?14:6,c,104*scale,3*scale,.32,267*scale,'star');
      fx.spawnLight(x,foot,l.unitW*.52,c,.24);
    }
  }
}
