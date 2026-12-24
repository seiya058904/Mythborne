import { fmt } from './insignia';
import './powerDigits.css';

/** Only carry into the next wheel when *all* lower wheels cross nine.
 * Before that instant a small lift hints at the approaching carry without
 * ever putting the next glyph closer to the centre than the real one.
 * The same path in reverse handles a loss of power. */
export function wheelLift(value:number,place:number) {
  const base=Math.floor(value);
  const phase=value-base;
  if(place===1 || (base+1)%place===0) {
    return Math.min(.49,Math.max(-.49,phase<.5?phase:phase-1));
  }
  return .1*Math.max(0,(value%place/place-.76)/.24);
}

/**
 * Each digit moves into its detent as the count slows. Clip at the edge of the
 * numeral, never at the baseline. The DOM text always contains the actual count.
 */
export class PowerDigits {
  private stations:HTMLElement[]=[];
  private edge='';
  constructor(private readonly host:HTMLElement,private readonly start:number,private readonly goal:number) {
    host.classList.add('counting');
  }

  at(progress:number) {
    const value=this.start+(this.goal-this.start)*progress;
    const text=fmt(Math.round(value));
    if(this.stations.length!==text.length) {
      this.stations=Array.from(text,c=>{
        const slot=document.createElement('span');
        if(c===',')slot.className='separator';
        return slot;
      });
      this.host.replaceChildren(...this.stations);
      this.edge='';
    }
    const up=this.goal>this.start;
    let place=1;
    for(let i=text.length-1;i>=0;i--){
      const station=this.stations[i],digit=text[i];
      if(this.edge[i]!==digit)station.textContent=digit;
      if(digit===',')continue;
      const lift=progress<=0||progress>=1?0:wheelLift(value,place);
      const index=Number(digit)+1+lift;
      station.style.setProperty('--notch',(-index).toFixed(2)+'em');
      station.className=up?'advancing':'receding';
      place*=10;
    }
    this.edge=text;
    return text;
  }
}
