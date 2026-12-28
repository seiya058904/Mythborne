"""Compare two served builds in fresh Chrome profiles with a shared audio clock.

Run from the repo root. Example:
    python -B scripts/flagship_audio.py --base output/playwright/flagship/base --web dist --out output/playwright/flagship/audio/review

The recording tap reads the game's master output, before any OS/device latency.
Only dry effects are exported. Timings are diagnostic, not frame-rate gates.
"""
from __future__ import annotations

import argparse
import base64
import json
import math
import statistics
import wave
from contextlib import contextmanager
from pathlib import Path

from v3_film import av, local_web, np, sync_playwright

READY = "window.__MYTHBORNE__?.gl?.isReady() && !document.querySelector('#opening')?.open"
EFFECTS = "s.ctx?.state==='running' && s.buffers.size===24 && s.legends"
MUSIC = "s.getBgmMode()==='audio' && s.bgmBuffers.size===2"

# Leave the game's normal destination connected. The extra branch emits zeros
# to the browser while reading stereo PCM in blocks stamped by currentFrame.
TAP = r"""async () => {
  const x=s.ctx, rows=[], chunks=[];
  const code=__WORKLET__;
  const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
  await x.audioWorklet.addModule(url);
  URL.revokeObjectURL(url);
  const tap=new AudioWorkletNode(x,'meter',{channelCount:2,channelCountMode:'explicit'});
  tap.port.onmessage=e=>chunks.push(e.data);
  s.masterGain.connect(tap).connect(x.destination);
  window.mark=(kind,detail)=>rows.push({kind,detail,frame:Math.round(x.currentTime*x.sampleRate)});
  window.take=async save=>{
    await new Promise(r=>setTimeout(r,125));
    s.masterGain.disconnect(tap);
    tap.disconnect();
    tap.port.close();
    // On attach Chrome may repeat a currentFrame value for a few render
    // quanta, then catch up. Anchor ordered, lossless blocks to the median
    // observed start and keep clock exceptions in the raw log.
    const offsets=chunks.map(([frame],i)=>frame-2048*i).sort((a,b)=>a-b);
    const first=offsets[offsets.length>>1], count=chunks.length*2048;
    const clockExceptions=offsets.filter(x=>x!==first).length;
    if(!count||clockExceptions>chunks.length*.04)throw Error('unstable audio clock');
    const samples=save?new Int16Array(2*count):null;
    let peak=0,full=0,energy=0;
    chunks.forEach(([,l,r,index],n)=>{
      if(index!==n)throw Error('missing audio samples');
      for(let i=0;i<2048;i++){
        peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]));
        full+=Number(Math.abs(l[i])>=1)+Number(Math.abs(r[i])>=1);
        energy+=l[i]*l[i]+r[i]*r[i];
        if(samples){
          const j=(n*2048+i)*2;
          samples[j]=Math.round(Math.max(-1,Math.min(1,l[i]))*32767);
          samples[j+1]=Math.round(Math.max(-1,Math.min(1,r[i]))*32767);
        }
      }
    });
    let pcm='';
    if(samples){
      const bytes=new Uint8Array(samples.buffer);
      for(let i=0;i<bytes.length;i+=16384)pcm+=String.fromCharCode(...bytes.subarray(i,i+16384));
    }
    return {pcm:btoa(pcm),first,count,rows,hz:x.sampleRate,peak,full,clockExceptions,rms:Math.sqrt(energy/(2*count)),
      baseLatency:x.baseLatency,outputLatency:x.outputLatency,playback:x.playbackStats?.toJSON()};
  };
}""".replace('__WORKLET__', json.dumps(r"""
class Meter extends AudioWorkletProcessor {
  constructor(){super();this.pos=0;this.index=0}
  process(inputs,outputs){
    if(!this.pos){
      this.first=currentFrame;
      this.l=new Float32Array(2048);
      this.r=new Float32Array(2048);
    }
    const [stereo]=inputs;
    if(stereo.length){
      this.l.set(stereo[0],this.pos);
      this.r.set(stereo[1]||stereo[0],this.pos);
    }
    this.pos+=outputs[0][0].length;
    if(this.pos===2048){
      this.port.postMessage([this.first,this.l,this.r,this.index++],[this.l.buffer,this.r.buffer]);
      this.pos=0;
    }
    return true;
  }
}
registerProcessor('meter',Meter)
"""))

INFO = """() => {
  const audio=performance.getEntriesByType('resource').filter(e=>e.name.endsWith('.m4a'));
  const clips=[...s.bgmBuffers.values(),...s.buffers.values(),s.legends,s.noiseBuf].filter(Boolean);
  return {requests:audio.length,encodedBytes:audio.reduce((n,x)=>n+x.encodedBodySize,0),state:s.ctx?.state??'uninitialized',
    battleRequests:audio.filter(e=>e.name.endsWith('bgm_battle.m4a')).length,
    levels:s.ctx?[s.masterGain,s.bgmGain,s.sfxGain].map(n=>n.gain.value):null,
    pcmBytes:clips.reduce((n,x)=>n+x.length*x.numberOfChannels*4,0),song:s.currentBgmUrl,
    music:s.bgmBuffers.size,pendingSongs:s.bgmPromises.size,effects:s.buffers.size,bank:!!s.legends,hz:s.ctx?.sampleRate};
}"""

BATTLE = """() => {
  const stats=window.bench={nodes:{},voices:0,admitted:0,readouts:0,heroes:[]};
  // Count a cue against its actual recipient before the next GL submission.
  // The baseline callbacks lack target IDs. Never infer them from turn order.
  let frame=0,request;
  const submit=a.renderWebGL, cb=a.getChoreoCallbacks(false), present=cb.onEventPresented;
  const receipts=stats.receipts={events:[],cues:[]};
  a.renderWebGL=function(...args){frame++;return submit.apply(this,args)};
  cb.onEventPresented=function(ev){
    if(stats.heroes.length<6 && ['damage','heal','shield','death_intercept'].includes(ev.type) && !ev.dodged)
      receipts.events.push({frame,kind:ev.type,uid:ev.targetUid,clock:s.ctx.currentTime});
    return present.call(this,ev);
  };
  for(const name of ['onAudioSfx','onReadout']){
    const original=cb[name];
    cb[name]=function(...args){
      const kind=name==='onReadout'?'readout':args[0], uid=args[2];
      if(stats.heroes.length>=6 || !uid || !['readout','hit','crit','block','shatter','heal','shield'].includes(kind))
        return original.apply(this,args);
      request={frame,kind,uid,clock:s.ctx.currentTime,admitted:false};
      receipts.cues.push(request);
      try{return original.apply(this,args)}finally{request=undefined}
    };
  }
  for(const key of ['createGain','createBufferSource','createOscillator','createStereoPanner',
                    'createBiquadFilter','createDelay','createWaveShaper']){
    const create=s.ctx[key];
    if(create)s.ctx[key]=function(...args){
      if(stats.heroes.length<6)stats.nodes[key]=(stats.nodes[key]||0)+1;
      return create.apply(this,args);
    };
  }
  const claim=s.claimVoice;
  s.claimVoice=function(...args){
    const slot=claim.apply(this,args);
    if(stats.heroes.length<6)stats.voices=Math.max(stats.voices,this.activeVoices.length);
    if(slot && stats.heroes.length<6){
      if(request)request.admitted=true;
      stats.admitted++;
      if(slot.key==='readout')stats.readouts++;
    }
    return slot;
  };
  const start=a.startBattle.bind(a),execute=a.handleExecuteArena.bind(a);
  a.startBattle=stage=>start(stage,3201);
  a.battleAutoPlay=false;
  // Pressure fixture only. No fixture values are written to the game source.
  a.handleExecuteArena=()=>{
    if(a.battleState.round===1)for(const u of a.battleState.units)if(u.team==='player'){
      u.rage=100;u.plannedAction='ultimate';
    }
    return execute();
  };
  let last;
  const monitor=()=>{
    const actor=a.choreo?.action;
    if(actor!==last){
      if(last)mark('end',last.cast.deityId);
      if(last?.cast.casterUid.startsWith('p_') && last.cast.skillKind==='ultimate')
        stats.heroes.push(last.cast.deityId);
      if(actor)mark('cast',actor.cast.deityId);
      last=actor;
    }
    if(stats.heroes.length<6)requestAnimationFrame(monitor);
  };
  monitor();
}"""


def save(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding='utf8')


def db(value):
    return round(20 * math.log10(max(value, 1e-9)), 3)


@contextmanager
def game(browser, origin, touch=False, **settings):
    view = dict(width=390, height=844) if touch else dict(width=1440, height=810)
    ctx = browser.new_context(viewport=view, device_scale_factor=2 if touch else 1,
                              has_touch=touch, is_mobile=touch, locale='zh-CN')
    p = ctx.new_page()
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    preferences = dict(quality='high', battleSpeed=2, autoPlayCards=False, muted=False)
    preferences.update(settings)
    p.add_init_script("localStorage.setItem('mythborne_settings_v1',JSON.stringify(" +
                      json.dumps(preferences) + "))")
    try:
        p.goto(origin, wait_until='domcontentloaded')
        p.wait_for_function(READY)
        p.evaluate('performance.setResourceTimingBufferSize(1024);window.a=window.__MYTHBORNE__;window.s=a.sound;true')

        def click(selector):
            el = p.locator(selector + ':visible').first
            (el.tap if touch else el.click)()

        yield p, click
        assert not errors, errors
    finally:
        ctx.close()


def startup(browser, origin, route):
    touch = 'touch' in route.lower() or route.endswith('4x')
    with game(browser, origin, touch=touch, autoPlayCards=True, battleSpeed=1) as (p, click):
        if route.endswith('4x'):
            p.context.new_cdp_session(p).send('Emulation.setCPUThrottlingRate', {'rate': 4})
        data = {'beforeInput': p.evaluate(INFO)}
        if route.startswith('settings'):
            click('[data-open-modal=settings]')
            # The baseline can still be decoding its speculative battle song
            # well after the first menu downbeat. Include it in retained PCM.
            p.wait_for_function(EFFECTS + " && s.getBgmMode()==='audio' && !s.bgmPromises.size")
            p.wait_for_timeout(350)
            data['menu'] = p.evaluate(INFO)
            assert not data['menu']['pendingSongs']
            click('[data-close-modal]')
        p.evaluate("""()=>{
          const start=a.startBattle.bind(a),begin=a.beginBattle.bind(a);
          a.startBattle=stage=>start(stage,3201);
          const now=()=>performance.now();
          window.addEventListener('pointerdown',e=>{
            if(e.target.closest('[data-nav=campaign]'))window.press=now();
          },{capture:true,passive:true});
          window.addEventListener('click',e=>{
            if(e.target.closest('#btn-launch-battle'))window.launch=now();
          },{capture:true,passive:true});
          for(const cb of [a.getChoreoCallbacks(false),a.getChoreoCallbacks(true)]){
            const show=cb.onEventPresented;
            cb.onEventPresented=ev=>{
              if(!window.hit && ev.type==='damage' && !ev.dodged && (ev.amount>0||ev.shieldAbsorbed>0)){
                window.hit=now();
                window.gainAtHit=s.currentBgmUrl?.endsWith('bgm_battle.m4a')?s.currentBgmTrackGain.gain.value:0;
                window.target=ev.targetUid;
              }
              return show?.(ev);
            };
          }
          const claim=s.claimVoice.bind(s);
          s.claimVoice=(key,...args)=>{
            const slot=claim(key,...args);
            if(!window.contact && slot && ['sfx:atk_impact','sfx:hit_heavy','shield-block','shatter'].includes(key))
              window.contact=now();
            return slot;
          };
          a.beginBattle=(...args)=>{
            const at=performance.now(),clock=s.ctx.currentTime;
            const enter=s.crossfadeToBuffer.bind(s);
            window.cached=s.bgmBuffers.has('./assets/bgm/bgm_battle.m4a');
            s.crossfadeToBuffer=(url,buffer)=>{
              enter(url,buffer);
              if(url.endsWith('bgm_battle.m4a')){
                window.queueAt=now();
                window.scheduleMs=queueAt-at;
                window.scheduleClockMs=(s.ctx.currentTime-clock)*1000;
              }
            };
            const sample=()=>{
              if(s.currentBgmUrl?.endsWith('bgm_battle.m4a') && s.currentBgmTrackGain.gain.value>.01)
                window.fadeMs=performance.now()-at;
              else requestAnimationFrame(sample);
            };
            requestAnimationFrame(sample);
            return begin(...args);
          };
        }""")
        click('[data-nav=campaign]')
        click('#btn-launch-battle')
        p.wait_for_function("window.fadeMs > 0 && window.hit && window.contact")
        times = p.evaluate("""()=>({scheduleMs,scheduleClockMs,fadeMs,pressToSong:queueAt-press,
          launchToSong:queueAt-launch,launchToHit:hit-launch,songLead:hit-queueAt,contactMinusHit:contact-hit,
          gainAtHit})""")
        data.update({k: round(n, 5 if k == 'gainAtHit' else 1) for k, n in times.items()})
        data['target'] = p.evaluate('window.target')
        data['cached'] = p.evaluate('window.cached')
        p.wait_for_function(EFFECTS + " && " + MUSIC)
        data['battle'] = p.evaluate(INFO)
        assert data['battle']['battleRequests'] == 1, data
        return data


def delayed_input(browser, origin):
    # Dispatch activation without a pointer or key. The first real key must
    # start the battle track directly, never an obsolete menu cue.
    with game(browser, origin) as (p, click):
        p.evaluate("document.querySelector('[data-nav=campaign]').click()")
        p.wait_for_function('a.gl.battleAssetsLoaded && a.battleMod && a.settlementMod')
        p.evaluate("document.querySelector('#btn-launch-battle').click()")
        p.wait_for_function("a.screen==='battle'")
        before = p.evaluate(INFO)
        assert not before['requests'] and not before['song']
        p.keyboard.press('Shift')
        p.wait_for_function(EFFECTS + " && s.currentBgmUrl?.endsWith('bgm_battle.m4a')")
        after = p.evaluate(INFO)
        click('#btn-retreat')
        click('[data-retreat]')
        p.wait_for_function(MUSIC + " && s.currentBgmUrl?.endsWith('bgm_menu.m4a')")
        return dict(before=before, resumed=after, retreat=p.evaluate(INFO))


def first_tap(browser, origin):
    # Even a very quiet saved mix must apply before the first source starts.
    with game(browser, origin, touch=True, masterVol=.02, sfxVol=.02, bgmVol=.02) as (p, click):
        p.evaluate("""()=>{
          const play=s.play.bind(s);
          s.play=(name,...args)=>{
            if(name==='ui_tab'&&!window.readFirst){
              const levels=[s.masterGain,s.sfxGain,s.bgmGain].map(n=>n.gain.value);
              window.tapEnd=s.ctx.currentTime+.18;
              const tap=s.ctx.createAnalyser();
              tap.fftSize=32768;
              s.masterGain.connect(tap);
              window.readFirst=()=>{
                const pcm=new Float32Array(tap.fftSize);
                tap.getFloatTimeDomainData(pcm);
                s.masterGain.disconnect(tap);
                return {levels,peak:pcm.reduce((m,v)=>Math.max(m,Math.abs(v)),0)};
              };
            }
            return play(name,...args);
          };
        }""")
        click('[data-nav=campaign]')
        p.wait_for_function("s.ctx.currentTime>=window.tapEnd")
        data = p.evaluate('readFirst()')
        p.wait_for_function(EFFECTS + ' && ' + MUSIC + ' && a.gl.battleAssetsLoaded')
        return dict(levels=[round(x, 5) for x in data['levels']], peakDb=db(data['peak']))


def muted(browser, origin, key):
    with game(browser, origin, **{key: True if key == 'muted' else 0}) as (p, click):
        click('[data-nav=campaign]')
        p.wait_for_timeout(1800)
        before = p.evaluate(INFO)
        click('[data-open-modal=settings]')
        if p.locator('[data-pref-pane=sound]').is_visible():
            click('[data-pref-pane=sound]')
        if key == 'muted':
            click('input[data-setting=muted]')
        else:
            slider = p.locator('input[data-volume="' + key + '"]')
            slider.focus()
            p.keyboard.press('End')
        p.wait_for_function(EFFECTS + " && " + MUSIC +
                            " && [s.masterGain,s.bgmGain,s.sfxGain].every(n=>n.gain.value>.1)")
        return {'silent': before, 'restored': p.evaluate(INFO)}


def read_tap(page, keep=True):
    data = page.evaluate('save=>take(save)', keep)
    pcm = np.frombuffer(base64.b64decode(data.pop('pcm')), dtype='<i2').reshape(-1, 2)
    return data, pcm


def controls(browser, origin, out, clips, touch, candidate=False):
    with game(browser, origin, touch=touch, battleSpeed=1, bgmVol=0) as (p, click):
        click('[data-open-modal=settings]')
        p.wait_for_function(EFFECTS)
        p.evaluate(TAP)
        p.evaluate("""() => window.addEventListener('click', e=>{
            if(e.target.dataset.setting==='fastReveal')mark('toggle');
        },true)""")
        p.wait_for_timeout(350)
        for _ in range(8):
            click('input[data-setting=fastReveal]')
            p.wait_for_timeout(410)
        if not touch:
            # Controlled dry cues call the same engine. Keep these separate from actual clicks.
            p.evaluate("""async candidate=>{
               const wait=n=>new Promise(r=>setTimeout(r,n));
               mark('cards');
               for(let i=0;i<5;i++){s.playCardHover(i,5);await wait(75)}
               await wait(175);s.playGrowth(true);await wait(1300);
               for(const name of ['hit','crit','block','break','shield','heal','rescue','revive']){
                 mark(name);
                 if(name==='block')s.playBlock();
                 else if(name==='break')s.playRupture('shatter');
                 // V7.3.0 used plain heal for an intercept and the quiet
                 // ward layer under a major support cast for a revival.
                 else if(name==='rescue')s.playContact('heal',candidate?name:undefined);
                 else if(name==='revive')s.playContact('heal',candidate?name:'ward');
                 else s.playContact(name);
                 await wait(name==='revive'?860:610);
               }
            }""", candidate)
        data, pcm = read_tap(p)
    hz, rows = data['hz'], data['rows']
    for row in rows:
        start = row['frame'] - data['first']
        end = start + int(.35 * hz / 128) * 128
        assert 0 <= start < end <= len(pcm)
        blocks = pcm[start:end].astype(float).reshape(-1, 128, 2) / 32768
        rms = np.sqrt(np.mean(blocks ** 2, axis=(1, 2)))
        at = np.flatnonzero(rms > 10 ** (-48 / 20))
        row['onsetMs'] = round(128000 * int(at[0]) / hz, 2) if len(at) else None
        row['maxBlockDb'] = db(np.max(rms))
    clicks = [row['onsetMs'] for row in rows if row['kind'] == 'toggle']
    assert len(clicks) == 8 and None not in clicks, rows
    save(out / ('touch.json' if touch else 'desktop.json'), data)
    if not touch:
        split = next(r['frame'] for r in rows if r['kind'] == 'hit') - data['first'] - int(.05 * hz)
        clips['controls'] = hz, pcm[rows[0]['frame'] - data['first'] - int(.05 * hz):split]
        clips['materials'] = hz, pcm[split:]
    return statistics.median(clicks)


def battle(browser, origin, out, clips, dry):
    mix = dict(bgmVol=0) if dry else dict(bgmVol=1, masterVol=1, sfxVol=1)
    with game(browser, origin, **mix) as (p, click):
        click('[data-open-modal=settings]')
        click('[data-manage]')
        assert '空白存档' in p.locator('.profile').nth(1).inner_text()
        with p.expect_file_chooser() as chooser:
            click('[data-import="1"]')
        chooser.value.set_files('docs/Mythborne-V5-Endgame.json')
        click('[data-accept]')
        p.wait_for_function('a.save.slotIndex===1')
        click('[data-nav=campaign]')
        p.wait_for_function('a.gl.battleAssetsLoaded && a.battleMod && a.settlementMod')
        p.wait_for_function(EFFECTS + ('' if dry else ' && ' + MUSIC))
        p.evaluate(TAP)
        p.wait_for_timeout(180)
        p.evaluate(BATTLE)
        click('#btn-launch-battle')
        p.wait_for_function("a.screen==='battle' && !a.arrival.active && !a.choreo.isBusy()")
        click('#btn-execute-arena')
        p.wait_for_function('bench.heroes.length===6 || !!a.battleResult', timeout=90000)
        data, pcm = read_tap(p, dry)
        data.update(p.evaluate('bench'))
        data['settings'] = p.evaluate('s.settings')
    assert len(data['heroes']) == 6 and data['voices'] <= 6, data
    events, cues = data['receipts']['events'], data['receipts']['cues']
    for cue in cues:
        kinds = {'heal': ('heal', 'death_intercept'), 'shield': ('shield',)}.get(cue['kind'], ('damage',))
        cue['paired'] = any(ev['frame'] == cue['frame'] and ev['uid'] == cue['uid'] and ev['kind'] in kinds
                            for ev in events)
    if dry:
        assert not data['settings']['bgmVol']
        clips['battle'] = data['hz'], pcm
    save(out / ('battle.json' if dry else 'full.json'), data)
    return dict(nodes=sum(data['nodes'].values()), voices=data['voices'], admitted=data['admitted'],
                targeted=len(cues), sameFrame=sum(c['paired'] for c in cues),
                targetedAdmitted=sum(c['admitted'] for c in cues),
                readouts=data['readouts'], heroes=data['heroes'], peakDb=db(data['peak']),
                rmsDb=db(data['rms']), fullScale=data['full'], hz=data['hz'],
                clockExceptions=data['clockExceptions'], underruns=(data.get('playback') or {}).get('underrunEvents'))


def stereo48(hz, pcm):
    if hz == 48000:
        return pcm
    frame = av.AudioFrame.from_ndarray(np.ascontiguousarray(pcm.reshape(1, -1)), format='s16', layout='stereo')
    frame.sample_rate = hz
    r = av.AudioResampler(format='s16', layout='stereo', rate=48000)
    return np.concatenate([f.to_ndarray().reshape(-1, 2) for f in r.resample(frame) + r.resample(None)])


def staff_ward(data, pcm):
    # Take an uninterrupted sequence from the 48 kHz master. Pick a quiet
    # boundary within 45 ms of each cut, without changing the gain or fades.
    def boundary(hero, kind):
        row = next(r for r in data['rows'] if r['detail'] == hero and r['kind'] == kind)
        k = round((row['frame'] - data['first']) * 48000 / data['hz'])
        level = np.max(np.abs(pcm[k-2160:k+2161].astype(float)), axis=1)
        return k - 2160 + 25 + int(np.argmin(np.convolve(level, np.hanning(51), mode='valid')))

    assert data['heroes'][1:3] == ['sun_wukong', 'nuwa']
    return pcm[boundary('sun_wukong', 'cast'):boundary('nuwa', 'end')]


def support_cues(data, pcm):
    # Materials start 50 ms before the first hit. Compare the same 460 ms
    # window in each 48 kHz mono signal, allowing a 60 ms onset difference.
    stamps = {r['kind']: r['frame'] for r in data['rows']}
    result, spectra = {}, {}
    for name in ('heal', 'rescue', 'revive'):
        start = round((.05 + (stamps[name] - stamps['hit']) / data['hz']) * 48000)
        x = pcm[start:start+22080].astype(float).mean(axis=1) / 32768
        assert len(x) == 22080 and x.any()
        result[name] = dict(peakDb=db(np.max(np.abs(x))), rmsDb=db(np.sqrt(np.mean(x*x))))
        spectra[name] = np.fft.rfft(x, 65536) / np.sqrt(np.sum(x*x))
    for a, b in [('heal', 'rescue'), ('heal', 'revive'), ('rescue', 'revive')]:
        corr = np.fft.irfft(spectra[a] * np.conj(spectra[b]))[np.arange(-2880, 2881)]
        at = int(np.argmax(corr))
        result[a + '-' + b] = dict(correlation=round(float(corr[at]), 4), lagMs=round((at-2880)/48, 3))
    return result


def pair(path, base, web):
    a, b = stereo48(*base), stereo48(*web)
    gap = np.zeros((28800, 2), dtype='<i2')
    with wave.open(str(path), 'wb') as writer:
        writer.setparams((2, 2, 48000, 0, 'NONE', 'not compressed'))
        writer.writeframes(np.concatenate([a, gap, b]).astype('<i2').tobytes())
    return round((len(a) + len(gap)) / 48000, 3)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for key in ('base', 'web', 'out'):
        parser.add_argument('--' + key, required=True, type=Path)
    parser.add_argument('--repeats', type=int, choices=range(1, 11), default=3)
    args = parser.parse_args()
    clips, data = {'base': {}, 'web': {}}, {}
    for key in clips:
        (args.out / key).mkdir(parents=True, exist_ok=True)
        data[key] = {'entry': next((getattr(args, key) / 'assets').glob('index-*.js')).name}
    with local_web(args.base.resolve()) as a, local_web(args.web.resolve()) as b, sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome', args=['--enable-webgl', '--ignore-gpu-blocklist', '--mute-audio'])
        data['chrome'] = browser.version
        builds = [('base', a), ('web', b)]
        for route in ('direct', 'touch', 'touch4x', 'settings', 'settingsTouch', 'settings4x'):
            for i in range(args.repeats):
                for key, origin in builds[::1 if i % 2 == 0 else -1]:
                    result = startup(browser, origin, route)
                    save(args.out / key / f'{route}-{i}.json', result)
                    print(key, route, result['scheduleMs'], result['fadeMs'], flush=True)
                    d = data[key]
                    for metric in ('fadeMs', 'scheduleMs', 'launchToSong', 'launchToHit', 'songLead',
                                   'gainAtHit', 'contactMinusHit'):
                        d.setdefault(metric, {}).setdefault(route, []).append(result[metric])
                    hits = d.setdefault('cacheHits', {})
                    hits[route] = hits.get(route, 0) + int(result['cached'])
                    if route == 'settings':
                        d.setdefault('retained', []).append((result['menu'], result['battle']))
                    assert not result['beforeInput']['requests']
        for key, origin in builds:
            d, out = data[key], args.out / key
            settled = d.pop('retained')
            d['pcmMiB'] = {name: round(statistics.median(r[i]['pcmBytes'] for r in settled) / 2**20, 3)
                           for i, name in enumerate(('menu', 'battle'))}
            d['menuBytes'] = statistics.median(r[0]['encodedBytes'] for r in settled)
            save(out / 'delayed-input.json', delayed_input(browser, origin))
            d['firstTap'] = first_tap(browser, origin)
            if key == 'web':
                assert d['firstTap']['levels'] == [.02, .0168, .0108], d['firstTap']
            disabled = {}
            for setting in ('muted', 'masterVol', 'bgmVol', 'sfxVol'):
                print(key, setting, flush=True)
                disabled[setting] = muted(browser, origin, setting)
            save(out / 'muted.json', disabled)
            d['disabledRequests'] = {k: v['silent']['requests'] for k, v in disabled.items()}
            if key == 'web':
                for channel, index in [('muted', 0), ('masterVol', 0), ('bgmVol', 1), ('sfxVol', 2)]:
                    silent = disabled[channel]['silent']
                    if index == 0:
                        assert silent['state'] == 'uninitialized' and silent['levels'] is None, silent
                    else:
                        assert silent['levels'][index] < .001 and silent['state'] == 'running', silent
            d['desktopClickMs'] = controls(browser, origin, out, clips[key], False, key == 'web')
            d['touchClickMs'] = controls(browser, origin, out, clips[key], True)
            for mode in ('dry', 'full'):
                print(key, mode, flush=True)
                d[mode] = battle(browser, origin, out, clips[key], mode == 'dry')
        browser.close()
    for mode in ('dry', 'full'):
        assert data['web'][mode]['heroes'] == data['base'][mode]['heroes']
        assert data['web'][mode]['fullScale'] == 0
        assert data['web'][mode]['sameFrame'] == data['web'][mode]['targeted'] > 0
    assert data['web']['disabledRequests'] == dict(muted=0, masterVol=0, bgmVol=25, sfxVol=2)
    support = {'method': 'Normalized mono waveform cross-correlation in the first 460 ms, +/-60 ms alignment.'}
    for key, parts in clips.items():
        def take(name):
            return json.loads((args.out / key / name).read_text(encoding='utf8'))
        parts['staff-ward'] = 48000, staff_ward(take('battle.json'), stereo48(*parts['battle']))
        support[key] = support_cues(take('desktop.json'), stereo48(*parts['materials']))
    save(args.out / 'support.json', support)
    data['candidateStartsSec'] = {name: pair(args.out / (name + '.wav'), base, clips['web'][name])
                                  for name, base in clips['base'].items()}
    data['method'] = {
        'scheduleMs': 'beginBattle to track scheduled on Web Audio, main-thread performance.now, localhost',
        'launchToSong': 'capture-phase launch click to battle track scheduled, same wall clock',
        'launchToHit': 'launch click to first presented damage event, 1x, seed 3201, auto cards',
        'contactMinusHit': 'first impact voice admission minus first presented damage on the main thread, not acoustic onset',
        'songLead': 'time from battle track scheduling to first presented damage, not measured acoustic latency',
        'gainAtHit': 'battle crossfade gain when the first damage is presented, unrelated to saved mix gain',
        'firstTap': 'master, effects, music gains at first campaign tap with all sliders at 2%; mono analyser peak',
        'fadeMs': 'beginBattle to first animation frame with battle track gain > 0.01, localhost',
        'clickMs': 'median of 8 DOM clicks to first stereo 128-frame RMS above -48 dBFS on Web Audio clock',
        'touch4x': 'touch and settingsTouch also run with 4x CPU slowdown as touch4x and settings4x',
        'settingsTouch': '390x844 emulated touch, opened settings first, no hover and no CPU throttle',
        'cacheHits': 'profiles with battle music decoded before beginBattle, one song request per profile',
        'pcmMiB': 'median settled desktop settings route, decoded songs, 24 one-shots, legends and noise only',
        'menuBytes': 'median body bytes of audio resources before campaign intent on the same route',
        'battle': '2x, seed 3201, launch through sixth player ultimate, full rage in round one, dry and max',
        'targeted': 'hit, shield, heal and readout callbacks carrying a recipient ID. V7.3.0 did not pass IDs',
        'sameFrame': 'targeted callbacks sharing a recipient and GL submission with a matching non-dodged event',
        'targetedAdmitted': 'targeted callbacks admitted by the voice gate. Does not indicate acoustic onset',
        'nodes': 'created source, oscillator, gain, panner, filter, delay and shaper nodes during the battle sample',
        'voices': 'peak simultaneous admitted buses, excluding outgoing 32 ms fades',
        'clockExceptions': '2048-frame blocks away from the median start offset, contiguous indices checked separately',
        'underruns': 'browser-reported playback underrun events for this context, when exposed',
        'controls': '8 real UI clicks followed by a scripted 5-slot sweep and a growth cue',
        'materials': 'scripted hit, crit, block, break, shield, heal, rescue and revival, no score or music',
        'staff-ward': 'uncut Wukong and Nuwa sequence from the battle recording',
        'wav': 'old, 600 ms silence, candidate. Dry master output, no gain adjustment, stereo 48 kHz',
    }
    save(args.out / 'summary.json', data)
    print(json.dumps(data, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
