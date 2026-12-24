import { fmt } from './insignia';
import './powerDigits.css';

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
      // A slow wheel waits for its neighbour's last quarter-turn before carrying.
      const gap=value/place-Math.floor(Math.round(value)/place);
      const delta=progress===0||progress>=1?0:gap<0?gap:Math.max(0,(gap-.74)/.26);
      const index=Number(digit)+1+Math.max(-.49,Math.min(.97,delta));
      station.style.setProperty('--notch',(-index).toFixed(2)+'em');
      station.className=up?'advancing':'receding';
      place*=10;
    }
    this.edge=text;
    return text;
  }
}
