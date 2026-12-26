"""Check the real battle music graph and record the loop seam in isolated Chrome.

python -B scripts/v7_audio_loop.py --out output/v7/sound/loop
Use --full for a real-time 152 second pass. Otherwise seek to the last two
seconds when starting the battle source, leaving its loop points untouched.
"""
import argparse
import base64
import json
from pathlib import Path

import v3_choreography as harness

CHECK = """async full => {
  const a=window.__MYTHBORNE__, s=a.sound, ctx=s.ctx;
  a.loop=()=>{};
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  if (s.bgmMood!=='menu') throw Error('Expected non-battle entry');
  const menu=s.currentBgmSource;
  const original=await ctx.decodeAudioData(await (await fetch(s.currentBgmUrl)).arrayBuffer());
  if (menu.loopStart || menu.loopEnd || menu.buffer.length!==original.length)
    throw Error('Menu loop changed');
  for (let ch=0;ch<original.numberOfChannels;ch++) {
    const pcm=menu.buffer.getChannelData(ch);
    if (!original.getChannelData(ch).every((v,i)=>pcm[i]===v)) throw Error('Menu PCM changed');
  }
  const start=AudioBufferSourceNode.prototype.start;
  let entry, origin;
  AudioBufferSourceNode.prototype.start=function(t,offset,...args){
    if(this.loop && this.loopEnd) {
      entry=offset;
      origin=t;
      if (!full) offset=this.loopEnd-2;
    }
    return start.call(this,t,offset,...args);
  };
  if(!s.startAudioCapture()) throw Error('Cannot capture audio');
  await wait(180);
  s.setBgmMood('battle');
  for (let i=0;i<150 && s.currentBgmSource===menu;i++) await wait(20);
  AudioBufferSourceNode.prototype.start=start;
  const src=s.currentBgmSource;
  if (!src || !src.loop || !origin || Math.abs(entry-9.1)>.001 ||
      Math.abs(src.loopStart-9.146)>.001 || Math.abs(src.loopEnd-161.26)>.001)
    throw Error('Unexpected battle source');
  const until=full?src.loopEnd-entry:2;
  const report={entry,loopStart:src.loopStart,loopEnd:src.loopEnd,until,
    sampleRate:ctx.sampleRate,duration:src.buffer.duration,full,menuVerified:true,
    minGain:1,minCutoff:20000,minDuck:1,peak:0,peakReduction:0};
  const meter=ctx.createAnalyser(), frame=new Float32Array(2048);
  s.masterGain.connect(meter);
  s.setBgmMood('boss');
  s.duckBgm(5,.18);
  let n=0;
  while(ctx.currentTime-origin<until+2.1){
    if (s.currentBgmSource!==src) throw Error('Boss restarted music');
    if (n++%12===0) s.duckBgm(2,.18);
    if (ctx.currentTime-origin>.7)
      report.minGain=Math.min(report.minGain,s.currentBgmTrackGain.gain.value);
    report.minDuck=Math.min(report.minDuck,s.bgmDuckGain.gain.value);
    report.minCutoff=Math.min(report.minCutoff,s.distanceFilter.frequency.value);
    meter.getFloatTimeDomainData(frame);
    for(const v of frame)report.peak=Math.max(report.peak,Math.abs(v));
    report.peakReduction=Math.min(report.peakReduction,s.masterCompressor.reduction);
    await wait(17);
  }
  s.masterGain.disconnect(meter);
  const audio=await s.stopAudioCapture();
  s.setBgmMood('menu');
  await wait(700);
  if(s.currentBgmSource.buffer!==menu.buffer || s.currentBgmSource.loopEnd)
    throw Error('Menu restore failed');
  return {audio,report};
}"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', required=True, type=Path)
    parser.add_argument('--full', action='store_true')
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    errors = []
    with harness.source_browser() as (browser, url):
        page = harness.open_game(browser, url, 1280, 720, errors)
        page.locator('[data-nav=campaign]:visible').first.click()
        page.wait_for_function("""()=>{const s=window.__MYTHBORNE__.sound;
          return s.getBgmMode()==='audio' && s.bgmBuffers.size===2}""")
        result = page.evaluate(CHECK, args.full)
    report = result['report']
    print(report)
    (args.out/'music.webm').write_bytes(base64.b64decode(result['audio']))
    (args.out/'music.json').write_text(json.dumps(report, indent=2), encoding='utf8')
    assert report['minGain'] >= .999 and report['minDuck'] >= .999
    assert report['minCutoff'] >= 19999 and 0 < report['peak'] < 1
    assert not errors, errors


if __name__ == '__main__':
    main()
