/**
 * Assemble the reviewed, original effects into one AAC bank. This is a production
 * tool, not a prerequisite for running the game. Inputs are local stereo masters.
 * node scripts/build_battle_audio.mjs output/v6/foley/stems output/v6/press
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const [source, out] = process.argv.slice(2);
if (!source || !out) throw Error('Specify source directory and staging directory');
mkdirSync(out, {recursive:true});
const cuts = {
  metals: { staff:[.046,.939], crack:[2.18,3.282], blade:[4.20,5.482], snap:[6.31,6.778] },
  storm: { thunder:[.143,1.635], fire:[2.115,3.815], glass:[4.215,5.945] },
  breath: { silk:[.234,1.008], air:[2.28,2.823], inhale:[5.158,6.30], slam:[6.303,7.51] },
  rite: { chime:[.016,1.431], bowl:[2.096,3.7], qin:[4.19,6.251], gliss:[6.35,7.524] },
  beast: { eagle:[.092,1.172], hound:[2.26,2.763], dragon:[6.316,8.21] },
  tiger: { tiger:[.244,1.644] },
  temple: { drum:[0,2.485], void:[3.016,5.798] },
  bolts: { arc:[.044,1.527], bolt:[2.335,3.61], plasma:[4.665,5.927], clap:[6.907,8.512] },
  chasm: { stone:[0,1.18], quake:[2.287,3.784], crush:[4.603,5.703], ice:[6.894,8.12] },
  stream: { wave:[.414,2.013], dew:[4.914,5.666], gale:[7.283,9.342] },
};
const hz=48000, channels=2;
const directory={}, pieces=[];
const gap = 60; // milliseconds. Isolate AAC blocks and the voice gate's release.
const silence=Buffer.alloc(gap*hz/1000*channels*4);
let ms=0;
const pcm=['-ar',String(hz),'-ac',String(channels),'-f','f32le'];
for (const [master, cues] of Object.entries(cuts)) {
  const raw=execFileSync('ffmpeg',['-nostdin','-v','error','-i',join(source,master+'.wav'),...pcm,'pipe:1'],{maxBuffer:8*1024*1024});
  const samples=new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength/4);
  for (const [id,[start,end]] of Object.entries(cues)) {
    const lo=Math.round(hz*start)*channels,hi=Math.round(hz*end)*channels;
    const x=samples.slice(lo,hi);
    let peak=0,energy=0;
    for (let i=0;i<x.length;i++) {
      const t=Math.floor(i/channels)/hz;
      const envelope=Math.min(1,t/.003,(end-start-t)/(id==='inhale'?.018:.059));
      x[i]*=envelope;
      peak=Math.max(peak,Math.abs(x[i]));
      energy+=x[i]*x[i];
    }
    if (x.length!==hi-lo || peak<.005) throw Error('Invalid or quiet master '+master+': '+id);
    const rms=Math.sqrt(energy/x.length);
    const gain=Math.min(.625/peak,.105/rms);
    for(let i=0;i<x.length;i++)x[i]*=gain;
    pieces.push(silence,Buffer.from(x.buffer));
    ms+=gap;
    const len=Math.round(1000*(end-start));
    directory[id]=[ms/1000,len/1000];
    ms+=len;
    const db=x=>(20*Math.log10(x)).toFixed(1);
    console.log(id,db(peak*gain),db(rms*gain));
  }
}
const dest=join(out,'legends.m4a');
execFileSync('ffmpeg',['-nostdin','-v','error','-y',...pcm,'-i','pipe:0','-c:a','aac','-b:a','160k','-movflags','+faststart',dest],
  {input:Buffer.concat([...pieces,silence])});
writeFileSync(join(out,'legendCues.json'),'{\n'+Object.entries(directory).map(([name,pair])=>
  '  "'+name+'": '+JSON.stringify(pair)).join(',\n')+'\n}\n');
console.log('Duration', (ms+gap)/1000, 'sha256',createHash('sha256').update(readFileSync(dest)).digest('hex'));
