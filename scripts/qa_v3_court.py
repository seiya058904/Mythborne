"""Time the first visits to the collection and campaign using clean local Chrome sessions.

This measures page callbacks around real clicks, not presented FPS. Screenshots
are deliberately excluded. Use v3_film_present.py for combat presentation.
"""
import argparse
import re
from playwright.sync_api import sync_playwright
from v3_film import ROOT, OUTPUT, local_web, verify_web
from v3_film_present import READY, write

INSTRUMENT = """
  window.samples=[];
  window.tasks=[];
  window.changes=[];
  function sample(t){
    samples.push([Math.round(performance.now()*100)/100,t]);
    requestAnimationFrame(sample);
  }
  requestAnimationFrame(sample);
  new PerformanceObserver(list=>list.getEntries().forEach(t=>{
    tasks.push([t.startTime,t.duration]);
  })).observe({type:'longtask'});
  addEventListener('click',e=>{
    const key=e.target.closest('button');
    if (key) changes.push([performance.now(),key.dataset.nav || window.desired]);
  },true);
"""
SEQUENCE = ['roster','treasures','campaign','packs','roster','campaign']
TRAIN = [('roster','[data-nav=roster]'),('grow','[data-book-tab=grow]'),
         ('advance','[data-step-to="10"]'),('rank','[data-purchase="10"]'),
         ('settings','[data-open-modal=settings]'),('close','[data-close-modal]'),
         ('campaign','[data-nav=campaign]'),('launch','#btn-launch-battle')]


def visit(pw,origin,growth):
    browser=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-webgl','--ignore-gpu-blocklist'])
    try:
        page=browser.new_page(viewport={'width':1920,'height':1080},locale='zh-CN',
                              device_scale_factor=1,service_workers='block')
        page.context.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
        errors=[]
        page.on('pageerror',lambda err:errors.append(str(err)))
        page.on('console',lambda m:errors.append(m.text[:200]) if m.type=='error' else None)
        page.add_init_script(INSTRUMENT)
        page.goto(origin,wait_until='domcontentloaded')
        page.wait_for_function(READY,timeout=30000)
        page.evaluate("window.t0=performance.now();void 0")
        assert page.locator('.court-primer').count()==0
        page.wait_for_timeout(1777)
        path=TRAIN if growth else [(x,f'[data-nav={x}]') for x in SEQUENCE]
        for target,selector in path:
            page.evaluate('x=>{window.desired=x}',target)
            page.locator(selector+':visible').first.click()
            page.wait_for_timeout(840)
            if target in SEQUENCE:
                assert page.evaluate('window.__MYTHBORNE__.screen')==target
            if target=='rank':
                assert page.evaluate('window.__MYTHBORNE__.save.roster.nezha.level===10')
            if target=='launch':
                assert page.evaluate('window.__MYTHBORNE__.battleStage.id==="1-1"')
        data=page.evaluate("""()=>({
           ready:t0,cold:window.__MYTHBORNE__.coldStartMs,frames:samples,clicks:changes,tasks,
           resources:performance.getEntriesByType('resource').map(r=>[r.name.split('/').at(-1),
             r.startTime,r.duration,r.transferSize])
        })""")
        assert [screen for _,screen in data['clicks']]==[screen for screen,_ in path]
        assert not errors,errors
        data['browser']=browser.version
        return data
    finally:
        browser.close()


def intervals(data):
    result=[]
    for at,screen in data['clicks']:
        dt=[round(b[0]-a[0],1) for a,b in zip(data['frames'],data['frames'][1:])
            if b[0]>=at and a[0]<at+680]
        result.append(dict(screen=screen,maxMs=max(dt),over30=sum(v>30 for v in dt)))
    return dict(ready=round(data['ready']),cold=data['cold'],screens=result)


def run(args):
    web=(ROOT/args.web).resolve()
    out=OUTPUT/args.name
    report=dict(buildSha256=verify_web(web),trials=[])
    out.mkdir(parents=True,exist_ok=False)
    with local_web(web) as origin,sync_playwright() as pw:
        for n in range(args.trials):
            data=visit(pw,origin,args.growth)
            write(out/('round'+str(n)+'.json'),data)
            row=intervals(data)
            report['trials'].append(row)
            print(n,row['ready'],row['cold'],[v['maxMs'] for v in row['screens']],flush=True)
    write(out/'result.json',report)


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--web',required=True)
    cli.add_argument('--name',required=True)
    cli.add_argument('--trials',type=int,default=3)
    cli.add_argument('--growth',action='store_true',help='Measure the first training, settings and departure instead')
    options=cli.parse_args()
    if not re.fullmatch('[a-zA-Z0-9_-]+',options.name) or options.trials<1:
        cli.error('Choose a fresh directory and a positive trial count')
    run(options)
