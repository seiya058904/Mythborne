/** One local layer per active number. Work in a fixed oval around the type,
 * independent of DOM measurements, with a small raster on formation cards.
 * Both streams run on the combat clock (including pauses and 2x playback). */
const arcs=new WeakMap<HTMLElement,{ctx:CanvasRenderingContext2D,frame:number}>();
const TAU=Math.PI*2;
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
    const chain=new Path2D();
    chain.moveTo(x0,y0);
    let x=x0,y=y0;
    for(let i=1;i<=15;i++){
      const p=a-i*(minor?.077:.099);
      const flicker=Math.sin(61*age+i*5.27+n*3.4)*.38+Math.sin(i*7.6+16*age)*.38;
      const d=Math.sin(i*2.65+n*.7)+flicker;
      x=Math.cos(p)*(101*radii+d*5);
      y=Math.sin(p)*(34*radii+d*3.4)-x*.061;
      chain.lineTo(x,y);
      if(i===4||i===11){
        const reach=i===4?1:-1;
        chain.lineTo(x+Math.cos(p)*7,y+Math.sin(p)*6);
        chain.lineTo(x+Math.cos(p)*6+reach*6,y+Math.sin(p)*5);
        chain.lineTo(x+Math.cos(p)*15+reach*9,y+Math.sin(p)*12);
        chain.moveTo(x,y);
      }
    }
    c.strokeStyle=tint;
    c.globalAlpha=.28;c.lineWidth=storm?11:9;c.stroke(chain);
    c.globalAlpha=.94;c.lineWidth=storm?5.8:4.9;c.stroke(chain);
    c.globalAlpha=1;c.lineWidth=2.1;c.strokeStyle='#fffbe8';c.stroke(chain);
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

export function drawArc(el:HTMLElement,age:number,quiet:boolean) {
  const grade=(el.dataset.grade||el.parentElement?.parentElement?.dataset.grade) as keyof typeof colors;
  const duration=grade==='storm'?2.08:grade==='prism'?1.75:1.34;
  if(quiet || age<0 || age>=duration || !colors[grade]) {
    if(arcs.has(el)) {
      el.style.setProperty('--arc-light','0');
      arcs.get(el)!.frame=-1;
    }
    return;
  }
  let arc=arcs.get(el);
  if(!arc) {
    const host=el.querySelector<HTMLElement>('.damage-arc');
    if(!host)return;
    const layer=document.createElement('canvas');
    layer.setAttribute('aria-hidden','true');
    const scale=el.dataset.pinned?1:2;
    layer.width=280*scale;layer.height=130*scale;
    // These tiny, rapidly replaced layers rasterize cheaply on the CPU.
    // Avoid setting up a separate accelerated backing store on each hit.
    const ctx=layer.getContext('2d',{willReadFrequently:true});
    if(!ctx)return;
    ctx.setTransform(scale,0,0,scale,140*scale,65*scale);
    ctx.lineJoin=ctx.lineCap='round';
    host.append(layer);
    arc={ctx,frame:-1};
    arcs.set(el,arc);
  }
  const frame=Math.floor(age*48);
  if(arc.frame===frame)return;
  arc.frame=frame;
  const t=age/duration,phase=Math.sin(18*age);
  const strength=Math.min(1,age/.09,(1-t)*3);
  el.style.setProperty('--arc-light',(strength*(.94+.06*phase)).toFixed(2));
  el.style.setProperty('--arc-turn',(phase*6-8*t).toFixed(1)+'deg');
  el.style.setProperty('--arc-spread',(.72+.28*Math.min(1,age/.138)+.038*t).toFixed(3));
  el.style.setProperty('--arc-drift',(.4*t).toFixed(3)+'em');
  arc.ctx.clearRect(-140,-65,280,130);
  lightning(arc.ctx,age,grade);
}
