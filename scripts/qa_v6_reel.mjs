// Create a local, file:// friendly inspection room plus two 60 Hz films.
// All footage is re-read from captures. No re-render, easing or interpolation.
// node scripts/qa_v6_reel.mjs output/v6 output/playwright/v6/films-base output/playwright/v6/gallery output/v6/mix/film
import { readFileSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, relative, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

const [output,base,current,foley,...flags]=process.argv.slice(2);
if(!foley) throw Error('Arguments: output-directory baseline-frames new-frames audio-directory [--viewer]');
const root=resolve(output);
mkdirSync(root,{recursive:true});
const cast={
  sun_wukong:'孙悟空', nezha:'哪吒', pangu:'盘古', nuwa:'女娲',
  yang_jian:'杨戬', tongtian:'通天教主', hou_yi:'后羿', boss_luohou:'罗睺',
};
const json=file=>JSON.parse(readFileSync(file,'utf8'));
function take(dir,name) {
  const {profile,frames}=json(join(dir,name+'.json'));
  const start=frames[0].tick, n=frames.length;
  assert(profile.frames && profile.speed===1 && profile.phase===2 && !profile.reduced);
  const cues={};
  for (const [i,f] of frames.entries()) {
    assert.equal(f.tick,i+start);
    assert(!f.gl && existsSync(join(dir,f.file)),f.file);
    assert.equal(f.file,name+'-'+String(f.tick).padStart(4,'0')+'.jpg');
    if(f.cue)cues[f.cue]=i;
  }
  assert(cues.cut && cues.hit1);
  const title=frames[cues.cut].title.expected;
  return {src:relative(root,join(dir,name+'-')).replaceAll('\\','/'),start,n,cues,title};
}
const programs={};
for(const [screen,size] of [['wide','1280x720'],['portrait','390x844']]) {
  const cuts=[],args=[],filters=[],tracks=[];
  let count=0;
  for (const [id,label] of Object.entries(cast)) {
    const name=id+'-ultimate-'+(id.startsWith('boss_')?0:1);
    const before=take(join(base,size),name),after=take(join(current,size),name);
    const source=join(foley,id+'-ultimate-1');
    const taps=json(source+'.json').beats.filter(v=>v[1]==='contact').map(v=>v[0]);
    const beats=Object.entries(after.cues).filter(([c])=>c.startsWith('hit')).map(([,frame])=>frame);
    assert.equal(beats.length,taps.length);
    // Keep the Web Audio clock continuous. Only remove pre-roll (including
    // the setup turn in the boss fixture) and ramp the two exposed cuts.
    const offset=taps[0]-beats[0]/60;
    assert(offset>=0 && offset<4);
    const ms=taps.map((t,i)=>Math.round(1000*(t-offset-beats[i]/60)));
    assert(ms.every(delta=>Math.abs(delta)<34),'Recorded beat drift: '+ms.join(','));
    const i=cuts.length,duration=after.n/60;
    cuts.push({name:label,id,before,after,count,offset,ms});
    count+=after.n;
    args.push('-threads','2','-framerate','60','-start_number',String(after.start),
      '-i',join(current,size,name+'-%04d.jpg'),'-i',source+'.webm');
    filters.push('['+2*i+':v]trim=end_frame='+after.n+',setpts=PTS-STARTPTS,setsar=1,format=yuv420p[v'+i+']',
      '['+(2*i+1)+':a]atrim=start='+offset+',asetpts=PTS-STARTPTS,aresample=48000,apad,atrim=end_sample='+after.n*800+
      ',afade=t=in:d=0.032,afade=t=out:st='+(duration-.108)+':d=0.104[a'+i+']');
    tracks.push('[v'+i+'][a'+i+']');
  }
  programs[screen]={size,cuts,count};
  if(flags.includes('--viewer')) continue;
  const film=join(root,'Mythborne-6.0-'+screen);
  filters.push(tracks.join('')+'concat=n='+cuts.length+':v=1:a=1[video][audio]');
  const run=(...items)=>execFileSync('ffmpeg',['-nostdin','-v','error','-y',...items],{windowsHide:true,stdio:'inherit'});
  run(...args,'-filter_complex_threads','4','-filter_complex',filters.join(';'),
    '-map','[video]','-map','[audio]','-c:v','libx264','-preset','veryfast','-crf','16','-threads','8',
    '-pix_fmt','yuv420p','-r','60','-c:a','aac','-b:a','192k','-movflags','+faststart',film+'.mp4');
  run('-i',film+'.mp4','-map','0:v','-c:v','copy','-bsf:v','setts=pts=4*PTS:dts=4*DTS:duration=4*DURATION',
    '-an','-movflags','+faststart',film+'-slow.mp4');
  for(const [path,speed] of [[film+'.mp4',1],[film+'-slow.mp4',4]]){
    const {streams}=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',path],{windowsHide:true}));
    assert.equal(+streams[0].nb_frames,count);
    assert.equal(streams.length,speed===4?1:2);
    assert(Math.abs(+streams[0].duration-count/60*speed)<.001);
    assert.equal(streams[0].avg_frame_rate,speed===4?'15/1':'60/1');
    if(speed===1)assert(Math.abs(+streams[1].duration-count/60)<.04);
    console.log(size,streams[0].nb_frames,streams[0].avg_frame_rate,streams[0].duration,streams[1]?.codec_name??'mute');
  }
}
const html=readFileSync(new URL('v6-viewer.html',import.meta.url),'utf8');
writeFileSync(join(root,'观演.html'),html.replace('/*FOOTAGE*/null',()=>JSON.stringify(programs)));
writeFileSync(join(root,'reel.json'),JSON.stringify(programs,null,2)+'\n');
