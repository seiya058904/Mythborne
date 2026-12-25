import { add, bearing, extend, GOLD, IVORY, RED, TAU, type Brush } from './battleBrush';
import { lerpPoint, smooth } from './battleMotion';

// Material leaves the caster along the same sight line as the weapon. The
// first contact spends most of the wind. No camera-space confetti on a chain.
export function drawCastWind(b:Brush) {
  const f=b.frame;
  const {action:a,arena,windup,fade,home,launch,target,side,scale}=f;
  if(!a.strong || f.reduced || b.quiet)return;
  const {color,delivery,motif}=a.technique;
  const h=arena?.unitH??124*scale;
  const time=Math.max(0,a.time-a.windupAt);
  const spent=a.index?1:smooth(launch*1.18);
  const strength=windup*fade*(1-.64*spent);
  const sight=bearing(home,target);
  const n=b.gl.qualityTier==='low'?6:12;
  const centre={x:f.width*.5,y:f.height*.48};
  const axis=delivery==='void'?target:a.support?centre:home;
  for(let i=0;i<n;i++) {
    const depth=i*.618034%1;
    const u=(time*(.44+.29*depth)+i*.347)%1;
    const spin=i*2.39996+time*.46;
    const light=strength*Math.sin(u*Math.PI)*(.47+.43*depth);
    const s=h*(.059+.087*depth);
    const tone=i%4?color:IVORY;
    const jump=lerpPoint(home,target,spent*(.18+.74*u));
    switch(delivery) {
      case 'void': {
        // Luohou pulls both the edges and the far bank into the same well.
        const ray=spin-u*4.3;
        const r=h*(.44+1.95*(1-u));
        const p=add(axis,r*Math.cos(ray),r*.51*Math.sin(ray));
        b.quad(p,s*1.19,s*1.66,tone,light,ray+.78,60,0,false);
        break;
      }
      case 'tower': case 'cleave': {
        // The rising edge loosens the floor. Shards fall with the axe.
        const lift=motif==='genesis'?1.46:motif==='bronze'?.79:1;
        const p=add(jump,(depth-.5)*h*2.35,h*(.44-lift*4*u*(1-u)*(1-spent)));
        b.quad(p,s,s*(1.23+depth),tone,light,spin+u*2,55,0,false);
        break;
      }
      case 'blade': case 'arrow': case 'eye': case 'hound': {
        // Arrows collapse into one line, swords descend in four ranks.
        const rank=i%4-1.5;
        const offset=delivery==='blade'?rank*.51:(depth-.5)*1.86*(1-spent)+rank*.06;
        const p=extend(extend(jump,sight,h*(u-.43)*2.14),sight+1.571,h*offset);
        if(delivery==='blade')b.quad(p,s*.7,s*3.55,tone,light,sight+Math.PI/2,53,0,false);
        else b.quad(p,s*(2.87+spent*2),s*.34,tone,light,sight,43,.41,false);
        break;
      }
      case 'bolt': {
        // Split, staggered leaders. Thunder wings open from the ground,
        // twin whips seek the target, the imperial edict descends vertically.
        const wings=motif==='wings',twins=motif==='twin_drakes'||motif==='thunder_court';
        const p=add(twins?jump:axis,h*(depth-.5)*2.4,h*(wings?.6-u*1.9:u*1.85-1.57));
        const tip=add(p,(i%2?1:-1)*s*.55,(wings?-1:1)*s*1.09);
        b.wisp(p,tip,tone,light,s*.37);
        b.wisp(tip,add(tip,-(tip.x-p.x)*.52,(tip.y-p.y)*.89),IVORY,light*.71,s*.22);
        break;
      }
      case 'fire': case 'silk': case 'trinity': case 'avatar': {
        const fire=delivery==='fire'||a.cast.fuel;
        const p=add(jump,Math.sin(spin+u*2)*h*(.4+.47*u),h*(.58-u*1.69));
        const angle=Math.sin(spin+u*3)*.59;
        if(fire)b.quad(p,s*.82,s*(1.28+u),i%3?RED:GOLD,light,angle,51,0,false);
        else b.quad(p,s*1.36,s*(.26+.33*Math.abs(Math.cos(spin*3))),tone,light,spin+u*3,28,0,false);
        break;
      }
      case 'heal': case 'ward': case 'seal': case 'mirror': case 'music': {
        const angle=TAU*i/n+time*(motif==='taiji'?-1:.68);
        const r=h*(.46+.74*u);
        const p=motif==='strings'?add(home,h*(u-.5)*2.4,h*(i%7-3)*.138):
          add(home,Math.cos(angle)*r,h*(.33-.72*u)+Math.sin(angle)*r*.44);
        if(motif==='apricot'||motif==='decree'||motif==='sutra'||motif==='insight')
          b.quad(p,s*.89,s*1.89,tone,light,Math.sin(angle)*.66,51,1,false);
        else if(motif==='stones'||motif==='scales'||motif==='prayer')
          b.quad(p,s*.92,s*1.29,tone,light,angle,64,0,false);
        else b.star(p,s*1.12,tone,light,angle);
        break;
      }
      default: {
        const wave=delivery==='water'||delivery==='wind'||motif==='river'||motif==='torrent';
        const dir=wave?side:1;
        const p=add(jump,dir*h*Math.cos(spin)*(.44+u),h*(.54*Math.sin(spin)-u*.61));
        if(delivery==='orb')b.quad(p,s,s,tone,light,spin,64,0,false);
        else if(wave)b.quad(p,s*2.15,s*.68,tone,light,spin*.34,28,0,false);
        else b.quad(p,s*2.5,s*.41,tone,light,sight,43,.41,false);
      }
    }
  }
}
