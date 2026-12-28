"""One isolated Chrome process per visit, interleaved A/B then B/A.
A completed file can be resumed only with its original build and parameters.
"""
import argparse
import json
from pathlib import Path
from statistics import median

from v71_trials import VIEWS, local_web, sync_playwright


def metrics(session):
    return {row['name']:row['value'] for row in session.send('Performance.getMetrics')['metrics']}


def trial(pw,site,w,mode,cpu,visit):
    mobile=w<1000
    browser=pw.chromium.launch(channel='chrome',args=['--enable-webgl','--ignore-gpu-blocklist',
                                                    '--enable-precise-memory-info'])
    try:
        context=browser.new_context(viewport=dict(width=w,height=VIEWS[w]),has_touch=mobile,
                                    is_mobile=mobile,device_scale_factor=2 if mobile else 1,locale='zh-CN')
        page=context.new_page()
        page.set_default_timeout(60000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
        page.on('console',lambda m:errors.append(m.text[:180]) if m.type=='error' else None)
        session=context.new_cdp_session(page)
        if cpu>1:
            session.send('Emulation.setCPUThrottlingRate',dict(rate=cpu))
        if mode=='network':
            session.send('Network.enable')
            session.send('Network.emulateNetworkConditions',dict(offline=False,latency=40,
                         downloadThroughput=6400000,uploadThroughput=3200000))
        session.send('Performance.enable',{'timeDomain':'threadTicks'})
        d=visit(page,site,w,mode,session)
        return dict(d,version=browser.version,mode=mode,width=w,cpu=cpu,errors=errors)
    finally:
        browser.close()


def paired(description, visit, summarize, *, widths, cases, extra, keys, signature=None):
    parser=argparse.ArgumentParser(description=description)
    parser.add_argument('old',type=Path)
    parser.add_argument('new',type=Path)
    parser.add_argument('out',type=Path)
    parser.add_argument('--repeat',type=int,default=4)
    parser.add_argument('--widths',default=widths)
    parser.add_argument('--cases',default=cases)
    parser.add_argument('--cpu',type=int,help='Default is 4 for mobile emulation and 1 for desktop')
    args=parser.parse_args()
    modes=args.cases.split(',')
    if args.repeat<1 or (args.cpu is not None and args.cpu<1) or set(modes)-set(cases.split(','))-extra:
        parser.error('Expected positive repeat and known cases')
    args.out.mkdir(parents=True,exist_ok=True)
    with local_web(args.old.resolve()) as old, local_web(args.new.resolve()) as new, sync_playwright() as pw:
        for w in map(int,args.widths.split(',')):
            cpu=args.cpu or (4 if w<1000 else 1)
            for mode in modes:
                rows={'old':[],'new':[]}
                reference=None
                for i in range(args.repeat):
                    for label,url in [('old',old),('new',new)][::(-1 if i%2 else 1)]:
                        path=args.out/f'{label}-{w}-{mode}-{cpu}-{i}.json'
                        if not path.exists():
                            d=trial(pw,url,w,mode,cpu,visit)
                            d.update(id=label,pair=i)
                            path.write_text(json.dumps(d,ensure_ascii=False),encoding='utf8')
                        d=json.loads(path.read_text(encoding='utf8'))
                        assert d['id']==label and d['pair']==i and d['mode']==mode and d['width']==w and d['cpu']==cpu
                        build=(args.old if label=='old' else args.new)/'assets'/d['build']
                        assert build.is_file(),f'Mismatched build: {path}'
                        key=(d['version'],signature(d) if signature else d['gpu'])
                        if reference is None:
                            reference=key
                        assert key==reference,(path,key,reference)
                        row=summarize(d)
                        rows[label].append(row)
                        print(path.name,*[f'{k}={row[k]:.2f}' for k in keys if k in row],flush=True)
                summary={k:{key:round(median(v[key] for v in group),2) for key in sorted(set.intersection(*(set(r) for r in group)))}
                         for k,group in rows.items()}
                print(w,mode,summary,flush=True)
