#!/usr/bin/env python3
"""Record an uncut, real-time Mythborne battle from a single private Chrome tab.

    python scripts/v3_film.py --web output/v3/draft-web3 --fresh --name first
    node_modules/.bin/vite-node scripts/v3_film_cast.js
    python scripts/v3_film.py --web dist --name wukong

Only public web builds with the approved game samples are accepted. No desktop,
camera, microphone, personal profile, private music, screen synthesis or clock
control. Python Playwright, Chrome, PyAV and NumPy are local QA tools only.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import time
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlparse

import av
import numpy as np
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'output/v3/films'
CODECS = {
    'h264':'video/webm;codecs=h264,opus',
    'vp9':'video/webm;codecs=vp9,opus',
    'vp8':'video/webm;codecs=vp8,opus',
    'mp4':'video/mp4;codecs=avc1.42E01F,mp4a.40.2',
}


def verify_web(web):
    if not (web/'index.html').is_file() or not (web/'assets').is_dir():
        raise ValueError('Expected a regular public Vite web distribution.')
    allowed = json.loads((ROOT/'scripts/sfx_sha256.json').read_text(encoding='utf-8'))
    seen = set()
    fingerprint = hashlib.sha256()
    for path in sorted(web.rglob('*')):
        if path.resolve() != path or path.is_symlink() or path.name.lower() == 'bgm':
            raise ValueError('Refusing linked paths or local music')
        if path.is_dir():
            continue
        rel = path.relative_to(web).as_posix()
        if rel != 'index.html' and not rel.startswith('assets/'):
            raise ValueError('Unexpected distribution layout: '+rel)
        if path.suffix not in {'.css','.html','.js','.woff2','.txt','.json','.png','.m4a'}:
            raise ValueError('Unknown public asset type: '+rel)
        if path.suffix == '.m4a' and (rel != 'assets/sfx/'+path.name or path.name not in allowed):
            raise ValueError('Unapproved audio path')
        data = path.read_bytes()
        digest = hashlib.sha256(data).hexdigest()
        if path.suffix == '.m4a':
            if digest != allowed[path.name]:
                raise ValueError('Unapproved sample')
            seen.add(path.name)
        if path.suffix == '.js' and any(s in data for s in [b'bgm_battle.m4a', b'bgm_menu.m4a', b'data:audio/']):
            raise ValueError('Only a public game build is permitted')
        fingerprint.update((rel+'='+digest+'\n').encode())
    if seen != set(allowed):
        raise ValueError('Missing approved sound samples')
    return fingerprint.hexdigest()


@contextmanager
def local_web(web: Path):
    class LoopbackServer(ThreadingHTTPServer):
        # Python 3.12 defaults to a backlog of five. A burst of atlas requests
        # can exceed that before the listener has accepted the previous batch.
        request_queue_size = 64

    class Handler(SimpleHTTPRequestHandler):
        def log_message(self,*args):
            pass

    with LoopbackServer(('127.0.0.1',0),partial(Handler,directory=str(web))) as server:
        origin = 'http://127.0.0.1:'+str(server.server_port)
        worker = Thread(target=server.serve_forever,daemon=True)
        worker.start()
        try:
            yield origin
        finally:
            server.shutdown()
            worker.join()


def intervals(pts):
    ms = np.sort(np.array(pts))
    if len(ms) < 2:
        return {}
    dt = np.diff(ms)
    return dict(n=len(ms),start=round(ms[0],2),end=round(ms[-1],2),
                hz=round(1000/np.mean(dt),2),
                p50=round(np.median(dt),2),p95=round(np.percentile(dt,95),2),
                p99=round(np.percentile(dt,99),2),maximum=round(np.max(dt),2),
                over33=int(sum(dt>33.5)),over50=int(sum(dt>50)),over100=int(sum(dt>100)),
                largest=[[round(ms[i],2),round(dt[i],2)] for i in np.argsort(-dt)[:8]])


def analyze(movie, log):
    streams = {'video':[], 'audio':[]}
    peak = energy = 0.0
    samples = clipped = 0
    with av.open(str(movie)) as file:
        info = {s.type: s.codec_context.name for s in file.streams}
        video = file.streams.video[0]
        assert video.width == log['width'] and video.height == log['height']
        for packet in file.demux():
            if packet.pts is not None:
                streams[packet.stream.type].append(float(packet.pts * packet.time_base)*1000)
            if packet.stream.type == 'audio':
                for frame in packet.decode():
                    values = frame.to_ndarray()
                    if np.issubdtype(values.dtype,np.integer):
                        values=values.astype('float32')/float(-np.iinfo(values.dtype).min)
                    peak = max(peak,float(np.max(np.abs(values))))
                    energy += float(np.sum(np.square(values)))
                    clipped += int(np.count_nonzero(np.abs(values)>=1))
                    samples += values.size
    start,end = log['recording'],log['end']
    raf = [t-start for t,_ in log['frames'] if start<=t<end]
    track = [ts for t,ts in log['captured'] if start<=t<end]
    summary = {
        'codecs':info, 'video':intervals(streams['video']), 'audio':intervals(streams['audio']),
        'raf':intervals(raf), 'inputTrack':intervals([t-track[0] for t in track]),
        'tasks':[[round(t-start),duration] for t,duration in log['tasks'] if start<=t<end],
        'duration':log['duration'], 'battle':log['battle'], 'errors':log['errors'],
        'sound':{'peakDbFS':round(20*np.log10(max(peak,1e-9)),2),
                 'rmsDbFS':round(10*np.log10(max(energy/max(1,samples),1e-18)),2),'fullScaleSamples':clipped},
        'actions':[[round(t-start),*entry] for t,*entry in log.get('actions',[]) if start<=t<end and entry[0]],
        'contacts':[[round(t-start),*entry] for t,*entry in log.get('contacts',[]) if start<=t<end],
        'banners':[[round(t-start),*entry] for t,*entry in log.get('banners',[]) if start<=t<end],
    }
    if not all(streams.values()) or peak < 1e-4:
        raise RuntimeError('Missing media track or silent game audio')
    return summary


def setup(page, origin, options, cast):
    if not options.fresh:
        profile = cast['save']
        for slot in range(2 if options.rehearse or options.warm else 1):
            data=json.dumps({**profile,'slotIndex':slot})
            init = f"if(location.origin==={json.dumps(origin)}) localStorage.setItem('mythborne_save_v1_slot_{slot}',{json.dumps(data)});"
            page.add_init_script(init)
    page.goto(origin,wait_until='domcontentloaded')
    page.wait_for_function("window.__MYTHBORNE__?.gl?.isReady() && !document.querySelector('#opening')?.open")
    init = (ROOT/'scripts/v3_film_capture.js').read_text(encoding='utf-8')
    wide,high=(780,1688) if options.portrait else (1920,1080)
    info = page.evaluate(init,dict(seed=cast['seed'],stage=cast['stage'],width=wide,height=high,
        fps=options.fps,bitrate=options.mbps*1_000_000,codec=CODECS[options.codec],probe=options.probe))
    print(info,flush=True)
    if not info['supported']:
        raise RuntimeError('Chrome cannot record this codec')
    if not options.fresh and info['saveVersion'] != profile['version']:
        raise RuntimeError('Build and fixture save versions differ')
    if options.portrait:
        page.locator('[data-nav=campaign]:visible').first.tap()
    else:
        page.locator('[data-nav=campaign]').first.click()
    page.wait_for_function("window.__MYTHBORNE__.sound.getBgmMode()==='fallback' && window.__MYTHBORNE__.sound.buffers.size===24")
    page.evaluate("() => document.fonts.ready.then(()=>true)")
    select_stage(page,cast['stage'],options.portrait)
    page.wait_for_timeout(700)


def select_stage(page, stage, portrait=False):
    chapter = '6' if stage.startswith('endless-') else stage.split('-')[0]
    if portrait:
        page.locator('[data-pane-to=route]').tap()
        page.locator(f'[data-select-ch="{chapter}"]').tap()
        if not page.locator(f'[data-select-stage="{stage}"]').is_visible():
            page.locator('[data-pane-to=route]').tap()
        page.locator(f'[data-select-stage="{stage}"]').tap()
        page.locator('[data-pane-to=squad]').tap()
        page.locator('#btn-launch-battle').wait_for(state='visible')
        return
    page.locator(f'[data-select-ch="{chapter}"]').click()
    page.locator(f'[data-select-stage="{stage}"]').click()
    page.locator('#btn-launch-battle').wait_for(state='visible')


def run(options):
    if not options.cast or any(not(c.isalnum() or c in '-_') for c in options.cast):
        raise ValueError('Invalid cast folder name')
    fixture=OUTPUT/options.cast/'cast.json'
    cast = {'seed':2719,'stage':'1-1'} if options.fresh else json.loads(fixture.read_text(encoding='utf-8'))
    name = options.name or time.strftime('%Y%m%d-%H%M%S')
    if not name or any(not(c.isalnum() or c in '-_') for c in name):
        raise ValueError('Invalid capture name')
    web = (ROOT/options.web).resolve()
    fingerprint = verify_web(web)
    out = OUTPUT/name
    out.mkdir(exist_ok=False,parents=True)
    movie = out/('master.mp4' if options.codec=='mp4' else 'master.webm')
    errors = []
    with local_web(web) as origin, sync_playwright() as pw:
        args=['--enable-webgl','--ignore-gpu-blocklist','--auto-accept-this-tab-capture']
        browser = pw.chromium.launch(channel='chrome',headless=True,args=args)
        try:
            view=(dict(viewport=dict(width=390,height=844),device_scale_factor=2,is_mobile=True,has_touch=True)
                  if options.portrait else dict(viewport=dict(width=1920,height=1080),device_scale_factor=1))
            context = browser.new_context(**view,locale='zh-CN',service_workers='block',accept_downloads=True)
            context.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
            page = context.new_page()
            page.on('pageerror', lambda e:errors.append(str(e)))
            page.on('response',lambda r:errors.append(f'{r.status} {urlparse(r.url).path}') if r.status>=400 else None)
            page.on('console',lambda m:errors.append([m.text[:400],m.location]) if m.type=='error' else None)
            setup(page,origin,options,cast)
            if options.warm or options.rehearse:
                page.locator('#btn-launch-battle').click()
                if options.rehearse:
                    page.wait_for_function("!!window.__MYTHBORNE__.battleResult",timeout=280000)
                    page.wait_for_timeout(1800)
                    page.locator('[data-result-tab="formation"]').click()
                else:
                    page.wait_for_timeout(options.warm*1000)
                    page.locator('#btn-retreat').click()
                    page.locator('[data-retreat]').click()
                # Rehearsal occupies slot 1 only. Use the in-game slot switch
                # so that the take starts on an untouched profile even after
                # warming the GPU paths for the victory scene.
                page.locator('[data-nav=title]').first.click()
                page.locator('[data-open-modal=slots]').first.click()
                page.locator('[data-switch-slot="1"]').click()
                page.wait_for_function("window.__MYTHBORNE__.save.slotIndex===1")
                page.locator('[data-nav=campaign]').first.click()
                select_stage(page,cast['stage'],options.portrait)
                page.wait_for_timeout(1000)
            initial=page.evaluate("""()=>{const s=window.__MYTHBORNE__.save;
              return {slot:s.slotIndex,battles:s.totalBattles,formation:s.formation,cleared:s.clearedStages,
                awakened:s.formation.filter(id=>id&&s.roster[id].awakened)}}""")
            if initial['battles']!=(0 if options.fresh else cast['save']['totalBattles']) or cast['stage'] in initial['cleared']:
                raise RuntimeError('Take must start before the first clear')
            if not options.fresh:
                realm = cast.get('realm')
                expected = {
                    None: {'sun_wukong','nezha','yang_jian'},
                    'west': {'zhu_bajie','sun_wukong','tang_sanzang','sha_wujing','guanyin'},
                    'stars': {'jiang_ziya','fuxi','shen_gongbao','hou_yi','laojun'},
                    'storm': {'ao_bing','zhao_gongming','wen_zhong','leizhenzi','yunxiao'},
                    'flame': {'xingtian','niu_mowang','tieshan','hong_haier','nuwa'},
                }[realm]
                if realm and cast['stage']!={'west':'endless-11','stars':'endless-13',
                                             'storm':'endless-14','flame':'endless-15'}[realm]:
                    raise RuntimeError('Incorrect realm for this team')
                if set(initial['awakened'])!=expected or initial['formation']!=cast['save']['formation']:
                    raise RuntimeError('Cast does not match the declared ascensions')
            if len(context.pages) != 1 or page.url != origin+'/' or errors:
                raise RuntimeError('Unexpected game page or console errors '+str(errors))
            if options.portrait:
                dims=page.evaluate("""()=>[innerWidth,innerHeight,devicePixelRatio,navigator.maxTouchPoints]""")
                assert dims[:3]==[390,844,2] and dims[3]>0, dims
                initial['viewport']=dims
            capture = page.evaluate("() => film.acquire()")
            print('Tab',capture['capture'],flush=True)
            page.wait_for_timeout(options.prebuffer*1000)
            if options.prime:
                page.evaluate("() => film.prime()")
            page.evaluate("() => film.start()")
            page.wait_for_timeout(450)
            if options.portrait:
                page.locator('#btn-launch-battle').tap()
            else:
                page.locator('#btn-launch-battle').click()
                page.mouse.move(1,1)
            if options.seconds:
                page.wait_for_timeout(1000*options.seconds)
            else:
                page.wait_for_function("!!window.__MYTHBORNE__.battleResult",timeout=280000)
                page.wait_for_timeout(2500)
            with page.expect_download(timeout=60000) as capture:
                log = page.evaluate("() => film.finish()")
            download = capture.value
            if download.suggested_filename != movie.name or not download.url.startswith('blob:'+origin+'/'):
                raise RuntimeError('Unexpected capture download')
            download.save_as(movie)
            log.update(browser=browser.version,options=vars(options),buildSha256=fingerprint,initial=initial)
            log['errors'].extend(errors)
            (out/'timeline.json').write_text(json.dumps(log,ensure_ascii=False),encoding='utf-8')
            (out/'fixture.json').write_text(json.dumps(cast,ensure_ascii=False,indent=2),encoding='utf-8')
            assert movie.stat().st_size == log['bytes']
        finally:
            browser.close()
    summary = analyze(movie,log)
    (out/'summary.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps({k:{a:b for a,b in v.items() if a in ('hz','maximum','p95','p99','over50','over100')} for k,v in summary.items() if k in ('raf','inputTrack','video')},ensure_ascii=False),flush=True)
    print(log['battle'],log['errors'],flush=True)
    if errors or log['errors'] or not log['battle'] or log['battle']['glError']:
        raise RuntimeError('Review captured errors')
    if not options.seconds and not log['battle']['settled']:
        raise RuntimeError('Missing settlement')
    if not options.seconds and not options.fresh:
        hits=[e[4:7] for e in summary['contacts'] if e[1:3]==['sun_wukong','ultimate']]
        expected=[[amount,crit,target] for take in cast['expect']['ultHits'] for amount,target,crit in take]
        if hits!=expected or log['battle']['round']!=cast['expect']['rounds']:
            raise RuntimeError(f'Staff contacts differ from the selected game: {hits} vs {expected}')
        if cast.get('realm'):
            if log['battle']['winner']!=cast['expect']['winner'] or log['battle']['cards']!=cast['expect']['cards']:
                raise RuntimeError('Unexpected realm result')
            if [row[1:] for row in summary['actions']]!=cast['expect']['casts']:
                raise RuntimeError('Check the action order against the realm audition')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--web',required=True,help='Public distribution directory only')
    parser.add_argument('--name',help='New folder under output/v3/films')
    parser.add_argument('--fresh',action='store_true',help='Unmodified new account, 1-1')
    parser.add_argument('--cast',default='casting-v3',help='Directory under output/v3/films produced by v3_film_cast.js')
    parser.add_argument('--warm',type=float,default=0,help='Rehearsal seconds before retreat')
    parser.add_argument('--rehearse',action='store_true',help='Complete a separate warmup battle before recording')
    parser.add_argument('--prebuffer',type=float,default=4,help='Tab capture warmup before MediaRecorder starts')
    parser.add_argument('--prime',action='store_true',help='Warm a separate encoder before recording')
    parser.add_argument('--portrait',action='store_true',help='Touch viewport, 390 by 844 at DPR 2')
    parser.add_argument('--probe',action='store_true',help='Also inspect input video frame timestamps')
    parser.add_argument('--codec',choices=CODECS,default='vp9')
    parser.add_argument('--mbps',type=int,default=28)
    parser.add_argument('--fps',type=int,choices=[30,60],default=60)
    parser.add_argument('--seconds',type=float,default=0,help='Short diagnostic, zero records an entire match')
    run(parser.parse_args())
