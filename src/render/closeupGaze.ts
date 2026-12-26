import gaze from './gaze.json';

type Eyes={points:Float32Array, pair:boolean, height:number, offset:number};
export const eyeMarks = new Map<string,Eyes>();
for(const [id,strokes] of Object.entries(gaze)) {
  const points=new Float32Array(16);
  points.set(strokes.flat());
  const offset=Array.from(id).reduce((h,c)=>(h*31+c.charCodeAt(0))%127,0)/127;
  const height=/^(leizhenzi|xingtian)/.test(id)?1.52:id.startsWith('guanyin')?.68:1;
  eyeMarks.set(id,{points,pair:strokes.length===4,height,offset});
}

/** A slightly quicker downward stroke and a soft lift. Both stay
 * between the portrait's entrance and the title's closing flash. */
export function breathAt(eyes:Eyes,t:number,delay=0) {
  if(!eyes.points[2])return 0;
  const time=t-.326-.214*eyes.offset-delay;
  const k=Math.min(1,Math.max(0,1-(time<0?-time/.036:time/.061)));
  return k*k*(3-2*k);
}
