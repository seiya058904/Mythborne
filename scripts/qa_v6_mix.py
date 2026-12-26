"""Record live Web Audio at the output of the game compressor in an isolated
Chrome profile. These are live wall-clock recordings of staged matches, using the
same fixtures and rendering path as qa_v6_stage (not a desktop audio capture)."""
from pathlib import Path
import argparse
import base64
import json

import v3_choreography as harness
from v61_visual.reverify_stage_v61 import patched_setup

RECORD = """async profile => {
  const a=window.__MYTHBORNE__, s=a.sound;
  await prepare(profile);
  s.applySettings({...a.settings,...profile.volume});
  await Promise.all([...a.presentation.brushes.values()].map(el=>el.decode()));
  await document.fonts.ready;
  await new Promise(resolve=>setTimeout(resolve,300));
  const meter=s.ctx.createAnalyser(), wave=new Float32Array(2048);
  s.masterGain.connect(meter);
  const stats={beats:[],parts:[],frames:[],voices:0,peak:0,reduction:0,minDuck:1,minCutoff:20000,deaths:0};
  const score=s.playScore, instrument=s.playTimbre;
  let origin=0;
  const time=()=>+(s.ctx.currentTime-origin).toFixed(4);
  s.playScore=function(beat,t){
    stats.beats.push([time(),beat,t.index,t.cast.deityId,t.last]);
    return score.call(this,beat,t);
  };
  s.playTimbre=function(dest,clip,...args){
    stats.parts.push([time(),clip,...args]);
    return instrument.call(this,dest,clip,...args);
  };
  try {
    if (!s.startAudioCapture()) throw Error('cannot capture audio');
    origin=s.ctx.currentTime;
    let active=false, prev=performance.now(), end=null;
    let tick=0;
    for(;;) {
      const now=await new Promise(requestAnimationFrame);
      const delta=now-prev, dt=Math.max(.001,Math.min(.1,delta/1000));
      prev=now;
      if(end===null) {
        const count=profile.fixed?Math.max(0,Math.round(time()*60)-tick):1;
        const step=profile.fixed?1/60:dt;
        for(let j=0;j<count;j++) {
          tick++;
          a.time+=step;
          if (a.choreo.hitstopTimer<=0) a.portraitTime+=step;
          a.updateState(step);
        }
        if(count) a.renderWebGL();
        const t=a.fx.actionFrame?.action;
        // V7 turbo resolves the queued actions without rendering a pose.
        if (profile.speed===3 && motionEvents().some(e=>e.type==='cast' &&
            e.deityId===profile.id && e.skillKind===profile.kind)) end=now;
        else if (t?.cast.deityId===profile.id && t.cast.skillKind===profile.kind)active=true;
        else if (active) end=now;
        else if (!a.choreo.isBusy()) throw Error('cast not found');
        stats.frames.push([time(),+delta.toFixed(2),t?.index,t?.phase,t?.time]);
      }
      stats.voices=Math.max(stats.voices,s.activeVoices.length);
      stats.reduction=Math.min(stats.reduction,s.masterCompressor.reduction);
      stats.minDuck=Math.min(stats.minDuck,s.bgmDuckGain.gain.value);
      stats.minCutoff=Math.min(stats.minCutoff,s.distanceFilter.frequency.value);
      meter.getFloatTimeDomainData(wave);
      for(const sample of wave)stats.peak=Math.max(stats.peak,Math.abs(sample));
      if(end!==null && now>end+390) break;
      if(time()>28)throw Error('capture timeout');
    }
    stats.deaths=motionEvents().filter(e=>e.type==='death').length;
    return {audio:await s.stopAudioCapture(),stats};
  } finally {
    s.masterGain.disconnect(meter);
    s.playTimbre=instrument;
    s.playScore=score;
  }
}"""

def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--out',type=Path,required=True)
    cli.add_argument('--speed',type=int,choices=[1,2,3],default=1)
    cli.add_argument('--dry',action='store_true')
    cli.add_argument('--fixed',action='store_true',help='Tick at 60 Hz against the audio clock to match stage captures')
    cli.add_argument('--max',action='store_true')
    cli.add_argument('--sweep',action='store_true',help='Make five enemies fragile to check clustered deaths')
    cli.add_argument('--casts',default='sun_wukong,nezha,pangu,nuwa,yang_jian:exclusive,tongtian,hou_yi,boss_luohou')
    args=cli.parse_args()
    args.out.mkdir(exist_ok=True,parents=True)
    errors=[]
    with harness.source_browser() as (browser,url):
        page=harness.open_game(browser,url,1280,720,errors)
        page.locator('[data-nav=campaign]:visible').first.click()
        page.wait_for_function("""()=>{const a=window.__MYTHBORNE__;return a.sound.legends?.duration>=45.7 &&
          a.sound.buffers.size===24 && a.sound.getBgmMode()==='audio'}""")
        setup=patched_setup()
        if args.sweep:
            setup=setup.replace('hpMult:24,atkMult:.8','hpMult:i===0?24:.1,atkMult:.8')
        page.evaluate(setup)
        for spec in args.casts.split(','):
            actor,_,kind=spec.partition(':')
            kind=kind or 'ultimate'
            player=not actor.startswith(('boss_','enemy_'))
            name=f'{actor}-{kind}-{args.speed}'
            volume={'masterVol':1,'bgmVol':1,'sfxVol':1} if args.max else {}
            if args.dry:volume.update(bgmVol=0)
            profile=dict(id=actor,kind=kind,name=name,volume=volume,fixed=args.fixed,speed=args.speed,skip=False,
                scene='primordial_chaos',realm=4,progression=player,awakened=player,reduced=False,phase=2)
            result=page.evaluate(RECORD,profile)
            data=result['stats']
            (args.out/(name+'.webm')).write_bytes(base64.b64decode(result['audio']))
            (args.out/(name+'.json')).write_text(json.dumps(data),encoding='utf8')
            print(name,len(data['frames']),round(data['peak'],3),round(data['reduction'],3),data['voices'],
                ' '.join(part[1] for part in data['parts']),flush=True)
            assert data['voices']<=6 and data['peak']<1
            if not (args.dry and args.speed==3):
                assert data['peak']>0.001
            assert data['minDuck']>=.999 and data['minCutoff']>=19999
            if args.speed<3 and kind!='basic':
                assert any(beat[1]=='contact' for beat in data['beats'])
                assert any(beat[1]=='release' for beat in data['beats'])
            if args.speed==3:
                assert not data['beats'] and not data['parts']
            if args.sweep and actor=='pangu' and kind=='ultimate' and args.speed<3:
                assert data['deaths']>=2
                assert len([p for p in data['parts'] if p[1]=='glass'])==1
                assert len([beat for beat in data['beats'] if beat[1]=='contact'])==1
            assert not errors,errors

if __name__=='__main__':
    main()
