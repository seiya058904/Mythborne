#!/usr/bin/env python3
"""Physical-machine comparison of browser presentation feedback; never records a desktop.

python -X utf8 scripts/v3_film_present.py --old output/v4/before --web dist --name public --pairs 4 --check-speeds

One headless public game tab in a fresh Chrome process per run. No screenshots,
video, network access outside the isolated loopback game server or frame-rate
emulation. Traces contain only compositor presentation feedback and user timing.
Chrome feedback is distinct from an optical measurement of a physical monitor.
"""
from __future__ import annotations

import argparse
import gzip
import hashlib
import json
import platform
import re
from collections import Counter
from threading import Event, Thread

import numpy as np
import psutil
from playwright.sync_api import sync_playwright
from v3_film import ROOT, OUTPUT, verify_web, local_web, select_stage
from v3_film_trace import begin, end

WIDTH, HEIGHT = 1920, 1080
MARKERS = ['mb-launch', 'mb-settlement', 'mb-end']
CATEGORIES = ['disabled-by-default-display.framedisplayed', 'blink.user_timing']
LIMITS = (1000 / 60, 1000 / 30, 50, 100)
MIB = 1024 ** 2
READY = "window.__MYTHBORNE__?.gl?.isReady() && !document.querySelector('#opening')?.open"
SOUND_READY = "window.__MYTHBORNE__.sound.getBgmMode()==='audio' && window.__MYTHBORNE__.sound.buffers.size===24"

INSTALL = """seed => {
  const game = window.__MYTHBORNE__;
  const launch = game.startBattle.bind(game);
  const canvas = game.gl.canvas;
  const shape = () => ({
    css: [innerWidth,innerHeight], canvas: [canvas.width,canvas.height],
    dpr: devicePixelRatio, tier: game.gl.qualityTier, visible: !document.hidden,
    speed: game.settings.battleSpeed, auto: game.settings.autoPlayCards,
    skip: game.settings.skipUltCutscene, reduced: game.settings.reducedMotion,
    sound: game.sound.getBgmMode()
  });
  window.__measurement = {started:false, finished:false, viewport:shape()};
  game.startBattle = (stage) => {
    const sample=window.__measurement;
    if (sample.started) throw Error('Unexpected second launch');
    sample.started=true;
    performance.mark('mb-launch');
    const result=launch(stage,seed);
    const inspect = () => {
      if (!game.battleResult || !document.getElementById('btn-retry-battle')) {
        requestAnimationFrame(inspect);
        return;
      }
      performance.mark('mb-settlement');
      setTimeout(() => {
        performance.mark('mb-end');
        sample.finished=true;
        sample.end=shape();
        sample.report=game.battleResult.report;
        sample.rewards=game.battleResult.reward;
        sample.stage=stage.id;
        sample.lostContext=canvas.getContext('webgl2').isContextLost();
      },1500);
    };
    requestAnimationFrame(inspect);
    return result;
  };
  const s=game.save;
  return {
    heroes:s.formation.map(id=>id ? [id,s.roster[id].level,s.roster[id].stars,s.roster[id].realm,s.roster[id].skillLv] : null),
    relics:s.equippedTreasures.filter(Boolean).map(id=>id?[id,s.treasures[id].level,s.treasures[id].refine]:null),
    deck:s.deckScrolls
  };
}"""


def write(path, value):
    with path.open('x', encoding='utf-8') as f:
        json.dump(value, f, ensure_ascii=False, indent=2)


def summarize(dt):
    if not len(dt):
        raise ValueError('No presentation intervals')
    seconds = float(np.sum(dt)) / 1000
    q = np.percentile(dt, [50, 95, 99, 99.9, 100])
    fields = dict(zip(('p50', 'p95', 'p99', 'p999', 'max'), [round(float(n),4) for n in q]))
    counts = {f'over{n}': int((dt > limit).sum()) for n, limit in zip((16,33,50,100), LIMITS)}
    return dict(samples=len(dt), seconds=round(seconds,4), fps=round(len(dt)/seconds,2), **fields,
                longFrames=counts, perMinute={k:round(60*c/seconds,2) for k,c in counts.items()})


def analyze(path):
    with gzip.open(path,'rt',encoding='utf-8') as f:
        events=json.load(f)['traceEvents']
    markers={m:[e['ts'] for e in events if e.get('name')==m and e.get('ph') in ('I','R','i')] for m in MARKERS}
    if not all(len(m)==1 for m in markers.values()):
        raise ValueError(f'Bad launch markers {markers}')
    start,settle,stop=(markers[k][0] for k in MARKERS)
    if not start < settle < stop:
        raise ValueError('Bad time order')
    draws=[e for e in events if e.get('name')=='Display::FrameDisplayed']
    if len(draws)<10 or len({e['pid'] for e in draws})!=1:
        raise ValueError(f'Expected one Chrome Viz presentation stream, got {len(draws)} markers')
    # More than one submitted frame can be acknowledged in a single refresh.
    # Count that refresh once. Never replace a missing timestamp with an rAF.
    timestamps=np.unique([e['ts'] for e in draws])
    i=int(np.searchsorted(timestamps,start,side='right'))-1
    j=int(np.searchsorted(timestamps,stop,side='left'))
    if i<0 or j>=len(timestamps):
        raise ValueError('Trace does not bracket the entire battle plus settlement')
    frames=timestamps[i:j+1]
    dt=np.diff(frames)/1000
    relative=(frames[1:]-start)/1000
    since_settle=(settle-start)/1000
    windows={'launch':dt[relative<=2000], 'play':dt[(relative>2000)&(relative<since_settle)],
             'settle':dt[relative>=since_settle]}
    worst=[dict(startMs=round(float(relative[k]-dt[k]),3), elapsedMs=round(float(dt[k]),3))
           for k in np.argsort(-dt)[:10]]
    duplicate=sum(e['ts']>=frames[0] and e['ts']<=frames[-1] for e in draws)-len(frames)
    return dict(full=summarize(dt), windows={k:summarize(v) for k,v in windows.items() if len(v)},
                duplicateFeedback=int(duplicate), untilSettlementMs=round(since_settle,3), worst=worst), dt


def process_snapshot(control):
    processes=control.send('SystemInfo.getProcessInfo')['processInfo']
    return {p['id']:(p['type'],p['cpuTime']) for p in processes if p['id']}


def memory_sample(pids):
    # Only processes listed by this disposable browser's CDP session. Private
    # commit and working set are sampled, not VRAM or exact high-water marks.
    values=Counter()
    for pid,(kind,_) in pids.items():
        try:
            m=psutil.Process(pid).memory_info()
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            continue
        values['workingSetMiB']+=m.rss
        values['privateMiB']+=getattr(m,'private',0)
        if kind=='GPU': values['gpuProcessWorkingSetMiB']+=m.rss
        if kind=='renderer': values['rendererWorkingSetMiB']+=m.rss
    return {k:round(v/MIB,2) for k,v in values.items()}


def sample_while_open(stop, samples, pids):
    while not stop.is_set():
        samples.append(memory_sample(pids))
        stop.wait(.5)


def metrics(session):
    return {m['name']:m['value'] for m in session.send('Performance.getMetrics')['metrics']}


def resources(before,after,old,new,samples):
    shared=set(old)&set(new)
    by_type=Counter()
    for pid in shared:
        by_type[new[pid][0]]+=new[pid][1]-old[pid][1]
    elapsed=after['Timestamp']-before['Timestamp']
    cpu=sum(by_type.values())
    return dict(wallSeconds=round(elapsed,3), cpuSeconds=round(cpu,3), meanCpuCores=round(cpu/elapsed,3),
                cpuSecondsByProcessType={k:round(v,3) for k,v in by_type.items()}, pidChanges=len(set(old)^set(new)),
                memorySamples=len(samples), startMemory=samples[0], endMemory=samples[-1],
                sampledPeak={k:max(s.get(k,0) for s in samples) for k in samples[0]},
                jsHeapMiB=[round(m['JSHeapUsedSize']/MIB,2) for m in (before,after)],
                browserDeltas={k:round(after[k]-before[k],5) for k in (
                    'ScriptDuration','LayoutDuration','RecalcStyleDuration','TaskDuration','LayoutCount','RecalcStyleCount')
                               if k in before and k in after})


def run(pw, web, out, key, digest, seed, speed=1, skip=False, reduced=False, cast=None):
    print('Running',key,flush=True)
    out.mkdir(parents=True,exist_ok=False)
    errors=[]
    stage=cast['stage'] if cast else '1-1'
    config=dict(autoPlayCards=True,quality='high',battleSpeed=speed,skipUltCutscene=skip,
                muted=False,reducedMotion=reduced)
    with local_web(web) as origin:
        browser=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-webgl','--ignore-gpu-blocklist'])
        try:
            context=browser.new_context(viewport={'width':WIDTH,'height':HEIGHT},locale='zh-CN',device_scale_factor=1,
                                        service_workers='block',accept_downloads=False)
            context.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
            page=context.new_page()
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.on('console',lambda m:errors.append([m.text[:220],m.location]) if m.type=='error' else None)
            page.add_init_script(f"if(location.origin==={json.dumps(origin)}) localStorage.setItem('mythborne_settings_v1',{json.dumps(json.dumps(config))})")
            if cast:
                profile=json.dumps({**cast['save'],'slotIndex':0})
                page.add_init_script(f"if(location.origin==={json.dumps(origin)}) localStorage.setItem('mythborne_save_v1_slot_0',{json.dumps(profile)})")
            control=browser.new_browser_cdp_session()
            session=context.new_cdp_session(page)
            gpu=control.send('SystemInfo.getInfo')['gpu']
            graphics={k:gpu['auxAttributes'].get(k) for k in ('glRenderer','skiaBackendType')}
            graphics.update({k:gpu['featureStatus'].get(k) for k in ('rasterization','webgl','gpu_compositing')})
            if 'swiftshader' in str(graphics).lower() or graphics.get('gpu_compositing')!='enabled':
                raise RuntimeError(f'Hardware GPU unavailable: {graphics}')
            page.goto(origin,wait_until='domcontentloaded')
            page.wait_for_function(READY)
            page.locator('[data-nav=campaign]').first.click()
            page.wait_for_function(SOUND_READY)
            page.evaluate("() => document.fonts.ready.then(()=>true)")
            if cast:
                select_stage(page,stage)
            button=page.locator('#btn-launch-battle')
            button.wait_for()
            page.wait_for_timeout(900)
            line=page.evaluate(INSTALL,seed)
            trace=out/'presentation.json.gz'
            session.send('Performance.enable')
            begin(control,CATEGORIES)
            page.wait_for_timeout(350)
            before=metrics(session)
            first=process_snapshot(control)
            samples=[]
            stop=Event()
            thread=Thread(target=sample_while_open,args=(stop,samples,first),daemon=True)
            thread.start()
            try:
                button.click()
                page.mouse.move(1,1)
                page.wait_for_function("window.__measurement.finished",polling=50, timeout=220000 if cast else 140000)
            finally:
                stop.set()
                thread.join(2)
            last=process_snapshot(control)
            after=metrics(session)
            samples.append(memory_sample(first))
            page.wait_for_timeout(300)
            end(page,control,trace)
            result=page.evaluate("window.__measurement")
            # Read the engine only once recording has stopped. Compare the full
            # final state including RNG, remaining HP, all piles and reward IDs.
            outcome=page.evaluate("""()=>{
              const {battleState,battleResult}=window.__MYTHBORNE__;
              return JSON.stringify({battleState,battleResult});
            }""")
            state=json.loads(outcome)
            if not state['battleResult']['winner'] or state['battleState']['phase']!='finished':
                raise RuntimeError('Missing final combat state')
            write(out/'outcome.json',state)
            result['outcomeSha256']=hashlib.sha256(json.dumps(state,sort_keys=True).encode()).hexdigest()
            raw=dict(browser=browser.version,buildSha256=digest,seed=seed,graphics=graphics,settings=config,
                     startingPosition=line,result=result,errors=errors,resources=resources(before,after,first,last,samples))
            write(out/'raw.json',raw)
        finally:
            browser.close()
    if errors or not result['finished'] or result['stage']!=stage or result['lostContext']:
        raise RuntimeError(f'Invalid battle or rendering error {errors}')
    for point in ('viewport','end'):
        snap=result[point]
        if (snap['css']!=[WIDTH,HEIGHT] or snap['canvas']!=[WIDTH,HEIGHT] or snap['dpr']!=1 or snap['tier']!='high' or not snap['visible'] or
            not snap['auto'] or snap['speed']!=speed or snap['skip']!=skip or snap['reduced']!=reduced or snap['sound']!='audio'):
            raise RuntimeError(f'Wrong render settings {snap}')
    measured,dt=analyze(trace)
    report=dict(key=key,**raw,**measured)
    write(out/'sample.json',report)
    print(key,report['full'],flush=True)
    return report,dt


def baseline_digest(web):
    # Historical builds differ in their UI atlases. Pin every file, including
    # both soundtrack files, without imposing today's asset set on yesterday.
    files = sorted(web.rglob('*'))
    for key in ('index.html', 'assets/bgm/bgm_menu.m4a', 'assets/bgm/bgm_battle.m4a'):
        if not (web/key).is_file():
            raise ValueError(f'Missing comparison asset {key}')
    digest = hashlib.sha256()
    for path in files:
        if path.is_symlink() or path.resolve()!=path:
            raise ValueError(f'Linked comparison path {path}')
        if path.is_file():
            rel = path.relative_to(web).as_posix()
            digest.update((rel+'='+hashlib.sha256(path.read_bytes()).hexdigest()+'\n').encode())
    return digest.hexdigest()


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--old',default='output/v4/before')
    parser.add_argument('--web',default='dist')
    parser.add_argument('--name',required=True)
    parser.add_argument('--seed',type=int,default=2719)
    parser.add_argument('--pairs',type=int,choices=range(1,9),default=4)
    parser.add_argument('--check-speeds',action='store_true')
    options=parser.parse_args()
    if not re.fullmatch('[A-Za-z0-9_-]+',options.name):
        raise ValueError('Invalid sample name')
    root=OUTPUT/options.name
    builds={'before':(ROOT/options.old).resolve(),'after':(ROOT/options.web).resolve()}
    digests={'before':baseline_digest(builds['before']), 'after':verify_web(builds['after'])}
    root.mkdir(parents=True,exist_ok=False)
    write(root/'config.json',dict(options=vars(options),builds=digests,trace=CATEGORIES,os=platform.system(),
        architecture=platform.machine(),logicalCpus=psutil.cpu_count(),memoryGiB=round(psutil.virtual_memory().total/1024**3,1)))
    samples,extra={},[]
    frames={k:[] for k in builds}
    baseline={}
    with sync_playwright() as pw:
        for i in range(options.pairs):
            for side in (list(builds) if i%2==0 else list(reversed(builds))):
                key=f'{i+1}-{side}'
                record,intervals=run(pw,builds[side],root/key,key,digests[side],options.seed)
                if samples:
                    first=next(iter(samples.values()))
                    for field in ('startingPosition','browser','graphics'):
                        if first[field]!=record[field]:
                            raise RuntimeError(f'Unmatched {field} in {key}')
                result=record['result']
                signature=result['outcomeSha256']
                if side in baseline and baseline[side]!=signature:
                    raise RuntimeError(f'Non-reproducible {side} result')
                baseline[side]=signature
                samples[key]=record
                frames[side].append(intervals)
        if options.check_speeds:
            for speed,skip,reduced in [(2,False,False),(3,False,False),(1,True,True)]:
                key=f'check-{speed}x'
                record,_=run(pw,builds['after'],root/key,key,digests['after'],options.seed,speed,skip,reduced)
                result=record['result']
                if baseline['after']!=result['outcomeSha256']:
                    raise RuntimeError(f'Different outcome at {key}')
                extra.append(key)
    if digests['before']!=baseline_digest(builds['before']) or digests['after']!=verify_web(builds['after']):
        raise RuntimeError('A build changed during sampling')
    combined={side:summarize(np.concatenate(series)) for side,series in frames.items()}
    write(root/'summary.json',dict(pooled=combined,order=list(samples),samples=samples,speedChecks=extra))
    print(json.dumps(combined,indent=2),flush=True)


if __name__=='__main__':
    main()
