import { add, extend, TAU } from './battleBrush';
import { smooth, type RGB } from './battleMotion';
import { Cards, arcPoint } from './cardStage';
import type { Current } from './battleVision';

const gems:RGB[]=[[1,.396,.284],[1,.806,.43],[.491,1,.716],[.396,.891,1],[.856,.552,1]];

/** Protective cards flow through one focal artefact, then move to the
 * actual recipients. The medic is not necessarily a beneficiary. */
export function cardWard(b:Cards) {
  const {frame:f,layout:{flight:k,id,d,center,side,age,strike}}=b;
  const a=f.action;
  const spin=a.time*.957;
  const w=d*(.631+.198*f.windup-.183*k);
  const t=smooth((k-.062)/.938);
  const altar=add(center,-side*w*.074,Math.sin(age*4.11)*.055*w-w*(.029+.075*t));
  const ground=add(altar,0,w*.326);
  let source=altar, trail:Current='jade';
  switch(id){
    case 'nuwa': {
      // The painted land rolls open, five pieces lift from the hills.
      const sky=add(altar,0,-.288*w);
      b.item(2,altar,w*(.411+.957*f.windup),side*.082*(1-f.windup),1,.234,w);
      b.glow('rainbow',sky,w*side*1.395,-.277*side,.82,w*.821);
      for(let i=0;i<5;i++){
        const theta=spin*1.766+i*TAU/5;
        const bead=add(sky,Math.cos(theta)*w*(.418-.274*t),Math.sin(theta)*w*.146);
        b.plate('tablets',24+i,bead,w*.187,theta*.16,1,.55);
      }
      source=sky;
      trail='prism';
      break;
    }
    case 'ao_bing': {
      const sea=add(ground,0,-w*.131);
      b.glow('tide',sea,w*1.821,0,.91,w*.863);
      b.plate('companions',10,altar,side*w*1.059,side*(-.329+.317*t),1,.233);
      source=add(altar,w*.288*side,-w*.207);
      b.glow('splinters',source,.381*w,spin);
      trail='ice';
      break;
    }
    case 'laojun': {
      const heat=add(altar,0,-w*(.284+.297*f.windup));
      b.item(1,altar,w*1.248,-spin*.884,.739);
      b.plate('offerings',4,ground,w*.742,Math.sin(18*age)*.036,1,.41);
      b.glow('fire',add(ground,0,-w*.243),w*.872,-Math.PI*.5,.846,w*.581);
      b.plate('tablets',25,heat,w*.296,.497*age,1,.61);
      source=heat;
      trail='gold';
      break;
    }
    case 'jiang_ziya': {
      const pole=add(ground,-side*w*.234,0);
      b.plate('instruments',10,ground,w*.489,0,.978);
      const wave=side*(.207*Math.sin(spin*5.14)-.32*(1-t));
      source=add(pole,w*side*.628,-w*.463+wave*w*.31);
      b.item(8,add(pole,side*w*.363,-w*.508),side*w*1.163,wave,1,.372);
      b.glow('shock',ground,w*1.331,0,.867,w*.472);
      trail='gold';
      break;
    }
    case 'sha_wujing': {
      // In portrait the caster leans into the space below the keel.
      const {wide,up}=b.layout;
      const hull=wide?altar:add(altar,0,d*(up?-.244:.244));
      const size=wide?w:w*.9;
      const river=add(hull,0,size*.353);
      b.glow('tide',river,side*size*1.83,0,.53,size*.591);
      b.item(14,hull,size*1.314*side,side*(.146*Math.sin(age*5.31)-.18*t));
      b.plate('offerings',9,add(hull,0,-size*.346),size*.331,-age*.124);
      source=river;
      trail='sea';
      break;
    }
    case 'guanyin': {
      const vessel=add(altar,-side*w*.158,-w*.121);
      const tilt=side*(.229+smooth(f.windup)*.527+t*.396);
      const neck=extend(vessel,tilt-Math.PI*.5,w*.422);
      b.plate('companions',11,ground,w*.923,0,1,.193);
      b.plate('offerings',5,vessel,w*side,tilt);
      b.glow('jade',neck,w*.281,-spin);
      source=neck;
      trail='jade';
      break;
    }
  }

  // Lift and flight are staggered. They converge on the shared contact.
  const w0=f.arena?.unitW??d*.421;
  const h=f.arena?.unitH??w0*1.25;
  const front=f.arena&&!f.arena.split?
    b.layout.up?f.arena.coordinates('player',1):f.arena.coordinates('enemy',4):undefined;
  f.receivers.forEach((target,i)=>{
    const delay=(i%3)*.042, travel=smooth((k-delay)/(1-delay));
    const landing=id==='sha_wujing'?add(target,0,h*.304):
      id==='jiang_ziya'?add(target,side*h*.057,h*.233):
      add(target,0,h*.154);
    const p=arcPoint(source,landing,travel,d*(.235+.067*(i%3)));
    const mid=arcPoint(source,p,.51,d*(.046+.122*travel));
    if(front){
      // Fan the two centre strands apart, then bring the outer gifts
      // in over the shoulder. Reserve space for the bead at the edge
      // of the screen, even when the source is a flag off the centre.
      const rear=Math.abs(landing.y-front.y)>h*.63;
      const dx=landing.x-front.x, wing=Math.sign(dx);
      const middle=Math.abs(dx)<w0*.43;
      if(rear&&!middle) {
        // Through the gap between the front cards, then into the palm.
        const lane=front.x+.564*dx;
        p.x=source.x+(lane-source.x)*smooth(travel*2)+(landing.x-lane)*smooth((travel-.845)/.155);
        mid.x=source.x+(lane-source.x)*smooth(travel);
      }else{
        const room=f.width*.5-w0*.42-.76*Math.abs(dx)-.24*wing*(source.x-front.x);
        const sway=middle?h*(rear?.625:-.625):wing*Math.max(0,Math.min(h*.822,room));
        // Peak late enough to miss the brow, at t = sqrt(.5). The
        // filament's midpoint follows the same curve at t / 2.
        const square=travel*travel;
        p.x+=4*sway*square*(1-square);
        mid.x+=sway*square*(1-.25*square);
      }
    }
    const flare=smooth(travel*4);
    const size=w0*(.248+.472*travel);
    b.trail(trail,source,mid,p,w0*.321,flare*(.726-.433*strike));
    if(id==='nuwa') {
      b.plate('tablets',24+i%5,p,size*.82,age+i,flare,.291);
      b.glow('jade',landing,w0*1.028,0,travel*.582,w0*.89,gems[i%5]);
    }else if(id==='jiang_ziya'){
      b.item(8,add(p,side*w0*.183,-w0*.12),side*size*.977,side*(.172*Math.sin(i+age*6)),flare);
    }else if(id==='guanyin'){
      b.plate('tablets',27,p,size*.458,spin,flare,.546);
      b.plate('companions',11,add(target,0,w0*.412),size*1.127,0,t,.242);
    }else if(id==='laojun'){
      b.plate('tablets',25,p,size*.608,spin,flare,.412);
    }else if(id==='sha_wujing'){
      // The wake curls under each card, leaving the portrait clear.
      const width=w0*(.64+.47*strike);
      b.plate('offerings',9,p,size*.407,-.067,flare,.182);
      b.glow('tide',p,width,0,flare*.61,width*.418);
    }else {
      const scale=(.81+.36*strike)*size;
      b.plate('offerings',9,p,scale,-.067,flare,.182,.874*scale);
      for(const n of [-1,1]) b.glow('frost',add(p,n*scale*.335,0),
        n*scale,.4*n,flare*.763,scale*1.195);
    }
  });
}
