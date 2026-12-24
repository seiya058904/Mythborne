#!/usr/bin/env python3
"""Diagnose startup and settlement stalls without screen capture.

    python scripts/v3_film_trace.py --web dist --name trace01

A diagnostic trace is instrumented and cannot serve as an FPS benchmark.
The browser is a single disposable local game tab. Never opens a personal
profile or an existing Chrome instance, and records no screenshots or audio.
"""
from __future__ import annotations
import argparse
from base64 import b64decode
import gzip
import json
from pathlib import Path
import time

from playwright.sync_api import sync_playwright
from v3_film import OUTPUT, ROOT, verify_web, local_web


def begin(session, categories):
    session.send('Tracing.start',{
        'transferMode':'ReturnAsStream','streamCompression':'gzip','streamFormat':'json',
        'traceConfig':{'recordMode':'recordAsMuchAsPossible','excludedCategories':['*'],'includedCategories':categories},
    })


def end(page,session,path):
    done=[]
    session.once('Tracing.tracingComplete',lambda data:done.append(data))
    session.send('Tracing.end')
    deadline = time.monotonic()+30
    while not done and time.monotonic() < deadline:
        page.wait_for_timeout(50)
    if not done or done[0].get('dataLossOccurred'):
        raise RuntimeError('Incomplete Chrome trace')
    stream=done[0]['stream']
    with path.open('xb') as file:
        while True:
            data=session.send('IO.read',{'handle':stream,'size':1024*1024})
            file.write(b64decode(data['data']) if data.get('base64Encoded') else data['data'].encode())
            if data.get('eof'):
                break
    session.send('IO.close',{'handle':stream})
    print(path.name, path.stat().st_size,flush=True)


def run(options):
    web=(ROOT/options.web).resolve()
    digest=verify_web(web)
    if not options.name or any(not(c.isalnum() or c in '-_') for c in options.name):
        raise ValueError('Invalid trace folder name')
    out=OUTPUT/options.name
    out.mkdir(parents=True,exist_ok=False)
    errors=[]
    with local_web(web) as origin, sync_playwright() as pw:
        flags=['--enable-webgl','--ignore-gpu-blocklist']
        if options.ganesh:
            flags.append('--disable-features=SkiaGraphite')
        if options.cpu_raster:
            flags.append('--disable-gpu-rasterization')
        browser=pw.chromium.launch(channel='chrome',headless=True,args=flags)
        try:
            context=browser.new_context(viewport={'width':1920,'height':1080},locale='zh-CN',device_scale_factor=1,
                                        service_workers='block',accept_downloads=False)
            context.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
            page=context.new_page()
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.on('console',lambda m:errors.append(m.text[:300]) if m.type=='error' else None)
            session=browser.new_browser_cdp_session()
            gpu=session.send('SystemInfo.getInfo')['gpu']
            graphics={k:gpu['auxAttributes'].get(k) for k in ('glRenderer','skiaBackendType')}
            graphics['features']={k:gpu['featureStatus'].get(k) for k in ('rasterization','webgl','gpu_compositing')}
            if options.ganesh and graphics['skiaBackendType'] != 'GaneshGL':
                raise RuntimeError('Control renderer unavailable')
            available=session.send('Tracing.getCategories')['categories']
            (out/'categories.json').write_text(json.dumps(available,indent=1),encoding='utf-8')
            categories=['blink.user_timing','devtools.timeline','disabled-by-default-devtools.timeline',
                        'devtools.timeline.frame','loading','v8','gpu','viz','cc','toplevel']
            if options.gpu:
                categories.extend(['disabled-by-default-gpu.service','disabled-by-default-gpu.device','skia','gpu.angle'])
            # Chromium builds with Perfetto can return an empty category
            # inventory even though a target accepts standard trace names.
            active=[k for k in categories if not available or k in available]
            print('Chrome',browser.version,active,flush=True)
            page.goto(origin,wait_until='domcontentloaded')
            page.wait_for_function("window.__MYTHBORNE__?.gl?.isReady() && !document.querySelector('#opening')?.open")
            page.evaluate((ROOT/'scripts/v3_film_trace.js').read_text(encoding='utf-8'))
            page.locator('[data-nav=campaign]').first.click()
            page.wait_for_function("window.__MYTHBORNE__.sound.getBgmMode()==='fallback' && window.__MYTHBORNE__.sound.buffers.size===24")
            page.evaluate("() => document.fonts.ready.then(()=>true)")
            page.wait_for_timeout(900)
            if not options.light:
                begin(session,active)
            page.evaluate("() => traceState.mark('open-trace')")
            page.locator('#btn-launch-battle').click()
            page.mouse.move(1,1)
            page.wait_for_timeout(4000)
            if not options.light:
                end(page,session,out/'opening.json.gz')
            page.wait_for_function("window.__MYTHBORNE__.battleState?.phase==='finished'",polling=50,timeout=70000)
            if not options.light:
                begin(session,active)
            page.evaluate("() => traceState.mark('end-trace')")
            page.wait_for_function("!!window.__MYTHBORNE__.battleResult",polling=50,timeout=50000)
            page.wait_for_timeout(1500)
            if not options.light:
                end(page,session,out/'settlement.json.gz')
            report=page.evaluate("() => traceState.report()")
            report.update(errors=errors,buildSha256=digest,browser=browser.version,graphics=graphics,
                          categories=active,options=vars(options))
            (out/'report.json').write_text(json.dumps(report,ensure_ascii=False),encoding='utf-8')
            if report['errors'] or report['glError']:
                raise RuntimeError('Review trace errors')
            return out
        finally:
            browser.close()


def complete_events(events):
    pending={}
    for event in events:
        if event['ph']=='X':
            yield event
        elif event['ph']=='B':
            pending.setdefault((event['pid'],event['tid']),[]).append(event)
        elif event['ph']=='E':
            stack=pending.get((event['pid'],event['tid']))
            if stack:
                start=stack.pop()
                yield {**start,'dur':event['ts']-start['ts']}


def trace_events(path):
    # Chrome writes one event per line. Stream it to avoid retaining hundreds
    # of megabytes of short compositor slices from a high-refresh-rate display.
    decoder=json.JSONDecoder()
    with gzip.open(path,'rt',encoding='utf-8') as file:
        for line in file:
            if line.startswith(']'):
                break
            if line.startswith('{"args":'):
                event,end=decoder.raw_decode(line)
                yield event
                if line[end:].lstrip().startswith(']'):
                    break


def analyze(out: Path):
    data=json.loads((out/'report.json').read_text(encoding='utf-8'))
    marks={m['name']:m['ms'] for m in data['marks']}
    launch=marks['mythborne-launch']
    spans=[(a,b) for (a,_),(b,_) in zip(data['rows'],data['rows'][1:]) if b>=launch and b-a>=32]
    evidence=[dict(start=round(a-launch,2),gap=round(b-a,2),threads={}) for a,b in spans]
    result=dict(marks={k:round(v-launch,2) for k,v in marks.items()},gaps=evidence,animations=data['longAnimations'])
    print('Markers',result['marks'],'Long tasks',data['longTasks'],flush=True)
    for trace in out.glob('*.json.gz'):
        events=[e for e in trace_events(trace) if e['name'] in ('thread_name','Paint') or e['name'].startswith('mythborne-')]
        threads={(e['pid'],e['tid']):e['args']['name'] for e in events if e['ph']=='M' and e['name']=='thread_name'}
        anchor=next(e for e in events if e['name'] in marks and e['name'].endswith('-trace'))
        origin=anchor['ts']/1000-marks[anchor['name']]
        targets=[e for e in complete_events(trace_events(trace)) if e.get('dur',0)>=1000]
        for row,(a,b) in zip(evidence,spans):
            painted=[e['args']['data'].get('nodeName','') for e in events if e['name']=='Paint' and a-55<=e['ts']/1000-origin<=a+6]
            if painted:
                row['recentPaintNodes']=list(dict.fromkeys(painted))
            for event in sorted(targets,key=lambda e:-e['dur']):
                start=event['ts']/1000-origin
                dur=event['dur']/1000
                if start>b+1 or start+dur<a-1:
                    continue
                tid=(event['pid'],event['tid'])
                label=threads.get(tid,str(tid))
                found=row['threads'].setdefault(label,[])
                if len(found)<10:
                    found.append([event['name'],round(start-launch,2),round(dur,2),round(event.get('tdur',0)/1000,2)])
        del events,targets
    (out/'analysis.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
    for item in evidence:
        top={k:v[:3] for k,v in item['threads'].items() if v and v[0][2]>5}
        print(item['start'],item['gap'],top,flush=True)


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--web',default='dist')
    cli.add_argument('--name',required=True)
    cli.add_argument('--light',action='store_true',help='Only timing marks and native long frame observers')
    cli.add_argument('--gpu',action='store_true',help='Add detailed GPU trace categories')
    cli.add_argument('--ganesh',action='store_true',help='Diagnostic control only, use the alternate Chrome Skia renderer')
    cli.add_argument('--cpu-raster',action='store_true',help='Diagnostic control only, request software tile rasterization')
    cli.add_argument('--read',action='store_true',help='Re-analyze a captured trace')
    args=cli.parse_args()
    folder=OUTPUT/args.name if args.read else run(args)
    analyze(folder)
