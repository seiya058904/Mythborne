import { HAND_LIMIT } from '../engine/handRules';

/** One geometry for WebGL, HUD hits and card placement. Never read a DOM box
 * to position a live unit. It may already be moving with the battle camera. */
const clamp=(x:number, min:number, max:number) => Math.max(min,Math.min(max,x));
export function battleLayout(w:number, h:number, boss:boolean) {
  const short=h<=520 && w>h;
  const split=w>=536 && w/h>=1.23;
  const stack=w<=710 && !short && !split;
  const twoTiers=boss && (stack || w<815);
  const top=(short?44:stack?48:clamp(h*.07,55,78))+(twoTiers?29:0);
  const sides=short?clamp(w*.163,68,135):stack?0:clamp(w*.144,108,226);
  const aspect=short?.91:stack?.731:.742;
  const preferred=short?clamp(h*.215,60,110):stack?clamp(h*.166,83,167):clamp(h*.214,105,246);
  // Budget all cards, gutters and both outer margins before laying out the arena.
  const fit=(w-sides*2-12-(HAND_LIMIT-1)*6)/HAND_LIMIT;
  const fanHeight=Math.min(Math.round(preferred),Math.floor(fit/aspect));
  const dock=fanHeight+(stack?60:short?10:20);
  const arenaTop=split?Math.max(top+7,h*.266):(w<=1090?top+24:top);
  const remaining=h-arenaTop-dock;
  const pitch=remaining/(split?2:4.12);
  const lane=split?Math.min(.118*w,.228*h):Math.min((w>=1050 && !short?.194:.291)*w,h*(short?.545:.335),352);
  const lateral=!split && !stack && lane>=135 && (short||pitch<102);
  // Boss zoom, engraved base plate and intent flag must all fit a lane.
  const unitH=split?Math.max(19,Math.min((pitch-(short?17:25))/1.12,lane*1.005,390)):
    Math.min((pitch-(lateral?3:13))/1.12,lane*.88,213);
  const unitW=Math.max(15,unitH*108/136);
  const handW=Math.round(Math.min(short?104:stack?114:181,fanHeight*aspect));
  const coordinates=(team:'player'|'enemy', slot:number)=>{
    const enemy=team==='enemy', row=(slot<3?0:1)+(enemy?0:2);
    if (split) {
      const front=enemy?slot>=3:slot<3;
      const side=(enemy?1:-1)*Math.min(w*(front?.242:.258),h*(front?.45:.476));
      return { x:Math.round(w/2+side+((slot%3)-1)*lane*(front?1:.953)),
        y:Math.round(arenaTop+pitch*(front?1.49:.49)) };
    }
    return {
      x:Math.round(w/2+((slot%3)-1)*lane-(lateral?Math.min(36,lane*.132):0)),
      y:Math.round(arenaTop+pitch*(row+.5+(enemy?0:.12))),
    };
  };
  return { width:w,height:h,short,stack,split,top,arenaTop,fanHeight,dock,pitch,lane,lateral,unitW,unitH,handW,sides,coordinates };
}
export type BattleLayout = ReturnType<typeof battleLayout>;

export function layoutVars(l:BattleLayout) {
  return Object.entries({
    'fan-h':l.fanHeight,'fan-w':l.handW,'dock-h':l.dock,'deck-wing':l.sides,
    'arena-top':l.arenaTop,'lane':l.lane,'row-h':l.pitch,'header-h':l.top,'card-w':l.unitW,'card-h':l.unitH,
  }).map(([k,v])=>`--${k}:${v.toFixed(1)}px`).join(';');
}

/** Give every cost, illustration and label its own visible space. A narrow
 * display flattens the fan first, without hiding a neighbouring card. */
export function fanPose(count:number, index:number, l:BattleLayout, width:number) {
  const mid=(count-1)/2;
  const u=(index-mid)/Math.max(1,mid);
  const step=Math.max(0,Math.min(l.handW*1.24,(width-10)/count));
  const slack=Math.max(0,(step-l.handW-3)/2);
  const maxAngle=Math.min(l.short?3:5,Math.atan(slack/l.fanHeight)*180/Math.PI);
  const arcY=u*u*Math.min(l.short?2:l.stack?4:8,maxAngle*1.6);
  return { offsetX:(index-mid)*step,arcY,deg:u*maxAngle,step };
}
