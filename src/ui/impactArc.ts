/** One local layer per active number. Work in a fixed oval around the type,
 * independent of DOM measurements, with a small raster on formation cards.
 * Both streams run on the combat clock (including pauses and 2x playback). */
interface ArcState {
  host: HTMLElement;
  ctx: CanvasRenderingContext2D;
  frame: number;
  grade: keyof typeof colors;
  light: string;
  turn: string;
  spread: string;
  drift: string;
}
const arcs=new WeakMap<HTMLElement,ArcState>();
const MAX_ARC_POOL = 6;
const arcPool1: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D }[] = [];
const arcPool2: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D }[] = [];
const TAU=Math.PI*2;
// Reusable polyline scratch buffer avoids per-frame Path2D heap allocations.
const MAIN_PTS=new Float32Array(32);
const BRANCH_PTS=new Float32Array(16);
const colors={
  violet:['#b857ff','#9d77ff','#ffe8ff'],
  prism:['#21edff','#ff3897','#ffbd38'],
  storm:['#9253ff','#ffd158','#36dfff']
};
function star(c:CanvasRenderingContext2D,x:number,y:number,r:number,angle:number) {
  const dx=Math.sin(angle),dy=Math.cos(angle);
  c.moveTo(x-dx*r,y-dy*r);
  c.lineTo(x+dy*r*.19,y-dx*r*.19);
  c.lineTo(x+dx*r,y+dy*r);
  c.lineTo(x-dy*r*.19,y+dx*r*.19);
  c.closePath();
  c.moveTo(x-dy*r*.74,y+dx*r*.74);
  c.lineTo(x+dx*r*.25,y+dy*r*.25);
  c.lineTo(x+dy*r*.74,y-dx*r*.74);
  c.lineTo(x-dx*r*.25,y-dy*r*.25);
  c.closePath();
}

function traceBolt(c:CanvasRenderingContext2D,branchLen:number) {
  c.beginPath();
  c.moveTo(MAIN_PTS[0],MAIN_PTS[1]);
  for(let i=2;i<32;i+=2) c.lineTo(MAIN_PTS[i],MAIN_PTS[i+1]);
  for(let b=0;b<branchLen;b+=8) {
    c.moveTo(BRANCH_PTS[b],BRANCH_PTS[b+1]);
    c.lineTo(BRANCH_PTS[b+2],BRANCH_PTS[b+3]);
    c.lineTo(BRANCH_PTS[b+4],BRANCH_PTS[b+5]);
    c.lineTo(BRANCH_PTS[b+6],BRANCH_PTS[b+7]);
  }
}

function lightning(c:CanvasRenderingContext2D,age:number,grade:keyof typeof colors) {
  const storm=grade==='storm', minor=grade==='violet';
  const palette=colors[grade];
  const phase=age*(storm?4.8:minor?3.9:4.35);
  const count=minor?1:storm?3:2;
  const radii=minor?1:1.08;
  // The leading stars circulate continuously. Their short branches change
  // shape locally, leaving the interior clear even for a seven-digit hit.
  for(let n=0;n<count;n++) {
    const a=phase+TAU*n/count-.62;
    const tint=palette[n];
    const x0=Math.cos(a)*101*radii, y0=Math.sin(a)*34*radii-x0*.061;
    MAIN_PTS[0]=x0; MAIN_PTS[1]=y0;
    let bLen=0;
    for(let i=1;i<=15;i++){
      const p=a-i*(minor?.077:.099);
      const flicker=Math.sin(61*age+i*5.27+n*3.4)*.38+Math.sin(i*7.6+16*age)*.38;
      const d=Math.sin(i*2.65+n*.7)+flicker;
      const x=Math.cos(p)*(101*radii+d*5);
      const y=Math.sin(p)*(34*radii+d*3.4)-x*.061;
      MAIN_PTS[i*2]=x; MAIN_PTS[i*2+1]=y;
      if(i===4||i===11){
        const reach=i===4?1:-1;
        const cp=Math.cos(p), sp=Math.sin(p);
        BRANCH_PTS[bLen]=x; BRANCH_PTS[bLen+1]=y;
        BRANCH_PTS[bLen+2]=x+cp*7; BRANCH_PTS[bLen+3]=y+sp*6;
        BRANCH_PTS[bLen+4]=x+cp*6+reach*6; BRANCH_PTS[bLen+5]=y+sp*5;
        BRANCH_PTS[bLen+6]=x+cp*15+reach*9; BRANCH_PTS[bLen+7]=y+sp*12;
        bLen+=8;
      }
    }
    traceBolt(c,bLen);
    c.strokeStyle=tint;
    c.globalAlpha=.28;c.lineWidth=storm?11:9;c.stroke();
    c.globalAlpha=.94;c.lineWidth=storm?5.8:4.9;c.stroke();
    c.globalAlpha=1;c.lineWidth=2.1;c.strokeStyle='#fffbe8';c.stroke();
    c.beginPath();
    star(c,x0,y0,10+3*Math.cos(16*age+n),.19*Math.sin(age*9));
    for(let k=1;k<(minor?5:9);k++) {
      const u=(age*1.47+.372*k+n*.26)%1;
      const q=a-.25*k-u*.42;
      const px=Math.cos(q)*(100+u*28);
      const py=Math.sin(q)*(34+u*20)-px*.072;
      star(c,px,py,(1-u)*(k%3?4.5:7.3),q+u*2);
    }
    c.lineWidth=2;c.strokeStyle=tint;c.stroke();
    c.fillStyle='#fffce4';c.fill();
  }
  // One outward spray that peels away from both ends of the struck value.
  if(age<.59){
    const u=1-(1-age/.59)**2;
    c.globalAlpha=1-u;c.lineWidth=1.85;c.beginPath();
    for(let i=0;i<(storm?17:10);i++){
      const a=i*2.4+.3;
      const x=Math.cos(a),y=Math.sin(a);
      c.moveTo(x*(80+u*56),y*(25+u*39));
      c.lineTo(x*(110+u*26),y*(43+u*21));
    }
    c.strokeStyle=storm?'#ffe397':minor?'#f9cfff':'#feffd0';c.stroke();
  }
}

// The contact strikes from above and splits along the baseline. Snap
// the return stroke to a new path once, then let the remaining sparks fall.
// All coordinates are local to the ink, outside the face of the digits.
function contact(c:CanvasRenderingContext2D,age:number,grade:keyof typeof colors) {
  const echo=age>=.108;
  const u=echo?(age-.108)/.202:age/.108;
  const side=echo?1:-1;
  const tint=grade==='violet'?'#85dfff':grade==='prism'?'#ffba56':'#75edff';
  const knee=echo?8:-4;
  c.beginPath();
  c.moveTo(133*side,-61);
  c.lineTo(108*side,-40);
  c.lineTo((115+knee)*side,-38);
  c.lineTo(96*side,-18);
  c.lineTo(108*side,-21);
  c.lineTo(89*side,10);
  c.lineTo(98*side,8);
  c.lineTo(76*side,34);
  c.lineTo(52*side,30+knee);
  c.lineTo(40*side,39);
  c.lineTo((4-33*u)*side,37);
  c.moveTo(103*side,-7);
  c.lineTo(119*side,-12);
  c.lineTo(116*side,-1);
  c.lineTo(135*side,4);
  c.moveTo(76*side,34);
  c.lineTo(87*side,48);
  c.lineTo(69*side,46);
  c.lineTo(60*side,57);
  c.strokeStyle=tint;
  c.lineWidth=10;
  c.globalAlpha=(1-u)*.24;
  c.stroke();
  c.lineWidth=4;
  c.globalAlpha=(1-u)*.95;
  c.stroke();
  c.lineWidth=1.65;
  c.strokeStyle='#fdffee';
  c.stroke();
  c.fillStyle='#ffffe1';
  for(let i=0;i<7;i++) {
    const x=Math.round(76+u*(i*15-49))*side;
    const y=Math.round(34-u*(i%3*11+9)+u*u*31);
    const size=i%2?2:4;
    c.fillRect(x,y,size,size);
  }
  c.globalAlpha=1;
}

export function drawArc(el:HTMLElement,age:number,quiet:boolean,width?:number) {
  const grade=(el.dataset.grade||el.parentElement?.parentElement?.dataset.grade) as keyof typeof colors;
  const duration=grade==='storm'?2.08:grade==='prism'?1.75:1.34;
  if(quiet || age<0 || age>=duration || !colors[grade]) {
    const prev=arcs.get(el);
    if(prev) {
      if(prev.light!=='0'){
        prev.host.style.setProperty('--arc-light','0');
        prev.light='0';
      }
      prev.frame=-1;
    }
    return;
  }
  const narrow=width===undefined ? typeof window!=='undefined' && window.innerWidth<720 : width<720;
  const scale=el.dataset.pinned || narrow ? 1 : 2;
  let arc=arcs.get(el);
  if(!arc || !arc.host.parentElement) {
    const host=el.querySelector<HTMLElement>('.damage-arc');
    if(!host)return;
    const pool=scale===1 ? arcPool1 : arcPool2;
    const reused=pool.pop();
    let layer:HTMLCanvasElement;
    let ctx:CanvasRenderingContext2D|null;
    if(reused) {
      layer=reused.canvas;
      ctx=reused.ctx;
    } else {
      layer=document.createElement('canvas');
      layer.setAttribute('aria-hidden','true');
      // These tiny, rapidly replaced layers rasterize cheaply on the CPU.
      // Avoid setting up a separate accelerated backing store on each hit.
      ctx=layer.getContext('2d',{willReadFrequently:true});
    }
    if(!ctx)return;
    host.append(layer);
    arc={host,ctx,grade,frame:-1,light:'',turn:'',spread:'',drift:''};
    arcs.set(el,arc);
  }
  // Reflow keeps a live hit and its canvas. Crossing the narrow breakpoint
  // must also update the backing store, even on the same paused frame.
  const {ctx}=arc;
  if(ctx.canvas.width!==280*scale) {
    ctx.canvas.width=280*scale;
    ctx.canvas.height=130*scale;
    ctx.setTransform(scale,0,0,scale,140*scale,65*scale);
    ctx.lineJoin=ctx.lineCap='round';
    arc.frame=-1;
  }
  const rate=scale===1 ? 30 : 48;
  const frame=Math.floor(age*rate);
  if(arc.frame===frame && arc.grade===grade)return;
  arc.grade=grade;
  arc.frame=frame;
  const t=age/duration,phase=Math.sin(18*age);
  const strength=Math.min(1,.36+age/.062,(1-t)*3);
  const light=(strength*(.94+.06*phase)).toFixed(2);
  const turn=(phase*6-8*t).toFixed(1)+'deg';
  const spread=(.72+.28*Math.min(1,age/.138)+.038*t).toFixed(3);
  const drift=(.4*t).toFixed(3)+'em';
  // Scope arc CSS variables to .damage-arc so the parent numeral text is never re-styled.
  const s=arc.host.style;
  if(arc.light!==light){s.setProperty('--arc-light',light);arc.light=light;}
  if(arc.turn!==turn){s.setProperty('--arc-turn',turn);arc.turn=turn;}
  if(arc.spread!==spread){s.setProperty('--arc-spread',spread);arc.spread=spread;}
  if(arc.drift!==drift){s.setProperty('--arc-drift',drift);arc.drift=drift;}
  arc.ctx.clearRect(-140,-65,280,130);
  lightning(arc.ctx,age,grade);
  if(age<.31) contact(arc.ctx,age,grade);
}

/** Recycle an expired floating-callout arc canvas so AoE bursts reuse
 * existing 2D backing stores instead of allocating and GCing canvases. */
export function releaseArc(el: HTMLElement): void {
  const arc = arcs.get(el);
  if (!arc) return;
  arcs.delete(el);
  const canvas = arc.ctx.canvas;
  canvas.remove();
  const pool = canvas.width === 280 ? arcPool1 : canvas.width === 560 ? arcPool2 : null;
  if (pool && pool.length < MAX_ARC_POOL) {
    arc.ctx.clearRect(-140, -65, 280, 130);
    pool.push({ canvas, ctx: arc.ctx });
  }
}

/** Exercise the same small SVG, gilt text and particle paths during the
 * existing HUD warm-up. Do not make the first landed crit pay for them. */
export function warmImpacts(layer:HTMLElement) {
  const host=document.createElement('div');
  host.className='battle-primer';
  host.inert=true;
  host.setAttribute('aria-hidden','true');
  for(const [i,grade] of ['violet','prism','storm'].entries()){
    const item=document.createElement('div');
    item.className='float-text ft-crit ft-major';
    item.style.cssText='left:50%;top:'+(27+22*i)+'%;--number:32px';
    item.dataset.grade=grade;
    item.innerHTML='<b data-face="-9800">-9800<i class="damage-arc"></i></b>';
    drawArc(item,.14,false);
    host.append(item);
  }
  layer.append(host);
  // Leave time for the external SVG image to be decoded and rasterized.
  setTimeout(()=>{
    for (const child of Array.from(host.children)) releaseArc(child as HTMLElement);
    host.remove();
  },450);
}
