#!/usr/bin/env python3
"""Inspect a local Mythborne game recording and the public Web Audio effects graph."""
import argparse
import json
import math

import av
import numpy as np
from v3_choreography import ROOT, source_browser, open_game


EVIDENCE=ROOT/'output/v3/films'


def db(n):
    return round(20*math.log10(max(float(n),1e-7)),2)


def samples():
    stats={}
    for path in sorted((ROOT/'public/assets/sfx').glob('*.m4a')):
        with av.open(str(path)) as movie:
            rate=movie.streams.audio[0].rate
            signal=np.concatenate([np.max(abs(f.to_ndarray()),axis=0) for f in movie.decode(audio=0)])
            peak=float(signal.max())
            stats[path.stem]={'peakDb':db(peak),'lengthMs':round(1000*len(signal)/rate),
                'first10pctMs':round(1000*np.argmax(signal>=peak*.1)/rate,1),
                'peakMs':round(1000*np.argmax(signal)/rate,1)}
    return stats


def performance(source):
    metadata=source/'sound-contacts.json'
    if not metadata.exists():
        metadata=source/'summary.json'
    events=json.loads(metadata.read_text('utf-8'))
    with av.open(str(source/'master.webm')) as movie:
        rate=movie.streams.audio[0].rate
        signal=np.zeros(math.ceil((events['duration']+240)*rate*.001))
        for frame in movie.decode(audio=0):
            i=round(frame.time*rate)
            sq=np.mean(frame.to_ndarray().astype(np.float64)**2,axis=0)
            signal[max(0,i):i+len(sq)]=sq[max(0,-i):]
    def rms(lo,hi):
        s=signal[round(rate*lo*.001):round(rate*hi*.001)]
        return db(math.sqrt(float(np.mean(s))))
    rows=[]
    for at,who,kind,idx,damage,crit,uid in events.get('contacts',[]):
        ticks=range(0,260,10)
        peaks=[rms(at+d,at+d+10) for d in ticks]
        rows.append({'time':at,'source':who,'type':kind,'index':idx,'crit':crit,'target':uid,
                     'rmsBefore':rms(at-110,at-10),'rmsAfter':rms(at,at+100),
                     'loudest10msDb':max(peaks),'offsetMs':ticks[int(np.argmax(peaks))]})
    return {'recording':source.name,'mix':events.get('sound'),'battle':events['battle'],'contacts':rows,
            'note':'Original mix incl. accompaniment. Relative peaks are not measurements of driver or device latency.'}


SYNTH=r"""async () => {
  const {SoundEngine}=await import('/src/audio/soundEngine.ts');
  const {DEFAULT_SETTINGS}=await import('/src/engine/saveManager.ts');
  const base=window.__MYTHBORNE__.sound;
  const rate=48000;
  const db=x=>+((20*Math.log10(Math.max(1e-7,x))).toFixed(2));
  async function render(play,speed=1) {
    const ctx=new OfflineAudioContext(2,rate*2,rate);
    // The real-time unlock guard is inapplicable to an offline graph.
    Object.defineProperty(ctx,'state',{value:'running'});
    const engine=new SoundEngine({...DEFAULT_SETTINGS,battleSpeed:speed});
    engine.ctx=ctx;
    engine.buffers=base.buffers;
    engine.sfxGain=ctx.createGain();
    engine.sfxGain.gain.value=DEFAULT_SETTINGS.sfxVol*.84;
    const compressor=ctx.createDynamicsCompressor();
    for(const p of ['threshold','knee','ratio','attack','release'])
      compressor[p].value=base.masterCompressor[p].value;
    const master=ctx.createGain();master.gain.value=DEFAULT_SETTINGS.masterVol;
    engine.sfxGain.connect(compressor).connect(master).connect(ctx.destination);
    let seed=127;
    const rand=Math.random;
    // Only the isolated sound graph is constructed here. No gameplay RNG or saved state is modified.
    try {
      Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
      play(engine);
    } finally { Math.random=rand; }
    const voices=engine.activeVoices.map(v=>v.key);
    const out=await ctx.startRendering(),l=out.getChannelData(0),r=out.getChannelData(1);
    let peak=0,at=0,sum=0;
    const bins=[];
    for(let start=0;start<l.length;start+=480){
      let left=0,right=0;
      for(let i=start;i<start+480;i++) {
        if(Math.max(Math.abs(l[i]),Math.abs(r[i]))>peak){
          peak=Math.max(Math.abs(l[i]),Math.abs(r[i]));at=i;
        }
        left+=l[i]*l[i];right+=r[i]*r[i];
      }
      sum+=left+right;
      bins.push([db(Math.sqrt((left+right)/960)),db(Math.sqrt(left/480)),db(Math.sqrt(right/480))]);
    }
    const rms=bins.map(b=>b[0]),threshold=Math.max(...rms)-20;
    if(!(peak>0&&peak<1))throw new Error('Unexpected peak '+peak);
    return {voices,peakDb:db(peak),peakMs:Math.round(at*1000/rate),rmsDb:db(Math.sqrt(sum/(2*l.length))),
       firstMs:rms.findIndex(b=>b>=threshold)*10,lastMs:rms.findLastIndex(b=>b>=threshold)*10+10,bins};
  }
  const hits=(v,t='ultimate',i=0,last=true,critical=false)=>e=>{
    e.playBattleCue('impact',v,t,i,last);
    if(critical)e.play('hit_heavy',.8);else e.play('atk_impact',.65);
  };
  const tests={
    normal:hits('nezha_silk','basic'),critical:hits('nezha_silk','basic',0,true,true),
    staff1:hits('wukong_cudgel','ultimate',0,false),
    staff2:hits('wukong_cudgel','ultimate',1,false),
    staff3:hits('wukong_cudgel','ultimate',2,true),
    staff2Crit:hits('wukong_cudgel','ultimate',1,false,true),
    staff3Crit:hits('wukong_cudgel','ultimate',2,true,true),
    returnWind:e=>e.playBattleCue('swing','wukong_cudgel','ultimate',1,false),
    openWind:e=>e.playBattleCue('swing','wukong_cudgel','ultimate',0,false),
    closeWind:e=>e.playBattleCue('swing','wukong_cudgel','ultimate',2,true),
    thrust:e=>e.playBattleCue('swing','nezha_windfire','exclusive',1,false),
    cross:e=>e.playBattleCue('swing','nezha_windfire','exclusive',2,false),
    finalLance:e=>e.playBattleCue('swing','nezha_windfire','exclusive',5,true),
    silkWind:e=>e.playBattleCue('swing','nezha_silk','ultimate',0,false),
    silkWrap:e=>e.playBattleCue('swing','nezha_silk','ultimate',1,true),
    silkBind:hits('nezha_silk','ultimate',1,true),
    lanceHit:hits('nezha_windfire','exclusive',1,false),
    lanceFinal:hits('nezha_windfire','exclusive',5,true),
    bowRelease:e=>e.playBattleCue('swing','houyi_arrows','ultimate',0,false),
    arrowPass:e=>e.playBattleCue('swing','houyi_arrows','ultimate',1,false),
    arrowPassLate:e=>e.playBattleCue('swing','houyi_arrows','ultimate',5,true),
    arrowHead:hits('houyi_arrows','ultimate',1,false),
    arrowLast:hits('houyi_arrows','ultimate',5,true),
    houndRush:e=>e.playBattleCue('swing','yangjian_hound','exclusive',0,false),
    houndReturn:e=>e.playBattleCue('swing','yangjian_hound','exclusive',1,true),
    houndFang:hits('yangjian_hound','exclusive',0,false),
    houndLast:hits('yangjian_hound','exclusive',1,true),
    eyeFlash:e=>e.playBattleCue('swing','yangjian_eye','ultimate'),
    eyeStrike:hits('yangjian_eye'),
    ward:e=>{ e.playBattleCue('impact','golden_bell','basic');e.play('skill_shield',.62) },
    scroll:e=>e.playCardFlight('art',undefined,{fromX:.08,toX:.92}),
    lance:e=>e.playCardFlight('martial',undefined,{fromX:.91,toX:.07}),
    draw4:e=>{for(let i=0;i<4;i++)e.playCardDraw(i)},
    afford:e=>e.playPower(true,false,false),
    milestone:e=>{e.playGrowth(true);e.playPower(true,true,true)},
    quick:e=>{for(let i=0;i<6;i++){e.playGrowth(false);e.playPower(true,false,false)}},
    pack:e=>e.play('pack_explode',.66),
    ui:e=>e.play('ui_select',.58),
  };
  const traces={};
  for(const [k,test] of Object.entries(tests))traces[k]=await render(test);
  traces.lance2=await render(tests.lance,2);
  traces.draw4x2=await render(tests.draw4,2);
  traces.returnWind2=await render(tests.returnWind,2);
  traces.arrowFast=await render(tests.arrowPass,2);
  traces.houndFast=await render(tests.houndRush,2);
  return {buffers:[...base.buffers.keys()].sort(),traces};
}"""


def inspect_audio():
    errors=[]
    with source_browser() as (browser,url):
        page=open_game(browser,url,1280,720,errors)
        page.locator('[data-nav=campaign]').first.click()
        page.wait_for_function('window.__MYTHBORNE__.sound.buffers.size>=24',timeout=8000)
        data=page.evaluate(SYNTH)
        page.close()
    if errors:
        raise RuntimeError(errors)
    t=data['traces']
    # The numerical assertions apply only to controlled, isolated effects.
    # The recorded track also contains accompaniment and preceding effects.
    assert t['critical']['rmsDb']>t['normal']['rmsDb']+1
    assert t['staff3']['rmsDb']>max(t['staff1']['rmsDb'],t['staff2']['rmsDb'])+1
    assert t['staff3']['lastMs']>t['staff1']['lastMs']
    assert t['pack']['firstMs']<50 and t['pack']['peakMs']<310
    assert t['returnWind2']['peakMs']<t['returnWind']['peakMs']<t['closeWind']['peakMs']<t['openWind']['peakMs']
    assert t['thrust']['lastMs']<190 and t['cross']['lastMs']<250 and t['finalLance']['lastMs']<295
    assert t['silkWrap']['lastMs']<310 and t['silkWind']['lastMs']<440
    assert t['lanceFinal']['rmsDb']>t['lanceHit']['rmsDb']
    assert t['bowRelease']['firstMs']<20 and 160<t['bowRelease']['lastMs']<440
    assert t['arrowFast']['lastMs']<95 and max(t['arrowPass']['lastMs'],t['arrowPassLate']['lastMs'])<=160
    assert t['arrowLast']['rmsDb']>t['arrowHead']['rmsDb']
    assert t['houndFast']['lastMs']<t['houndRush']['lastMs']<440
    assert t['houndReturn']['lastMs']<192 and t['eyeFlash']['lastMs']<440
    assert t['houndLast']['rmsDb']>t['houndFang']['rmsDb']
    assert t['draw4x2']['lastMs']<t['draw4']['lastMs']
    for key,direction in [('lance',1),('scroll',-1)]:
        _,left,right=t[key]['bins'][17]
        assert direction*(right-left)>1
        _,left,right=t[key]['bins'][34]
        assert direction*(left-right)>1
    return data


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--source',help='Optional directory under output/v3/films containing an uncut master.webm')
    parser.add_argument('--name',required=True)
    args=parser.parse_args()
    if not all(v.replace('-','').isalnum() for v in [args.name,args.source or 'none']):
        raise ValueError('Invalid evidence folder')
    report={'samples':samples()}
    if args.source:
        report['performance']=performance(EVIDENCE/args.source)
    report['webAudio']=inspect_audio()
    dest=EVIDENCE/args.name
    dest.mkdir(parents=True,exist_ok=False)
    (dest/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=1),'utf-8')
    for name,trace in report['webAudio']['traces'].items():
        print(name,trace['peakDb'],trace['rmsDb'],trace['firstMs'],trace['peakMs'],trace['lastMs'])
