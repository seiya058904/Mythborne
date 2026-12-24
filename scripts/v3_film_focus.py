#!/usr/bin/env python3
"""Short, single-tab cold launch diagnosis for first rounds on public V3 builds.

python -X utf8 scripts/v3_film_focus.py --web dist --cast casting-take-02 --name focus-a
"""
from __future__ import annotations

import argparse
import gzip
import json
import re

import numpy as np
from playwright.sync_api import sync_playwright
from v3_film import ROOT, OUTPUT, verify_web, local_web, select_stage
from v3_film_present import READY, SOUND_READY, WIDTH, HEIGHT, CATEGORIES, write, summarize
from v3_film_trace import begin, end

START="""({seed,seconds})=>{
  const game=window.__MYTHBORNE__,launch=game.startBattle.bind(game);
  window.__cold={changes:[]};
  game.startBattle=stage=>{
    performance.mark('cold-launch');
    const start=performance.now(), ret=launch(stage,seed);
    let prev='';
    const inspect=()=>{
      const b=game.choreo.brief, cut=game.choreo.activeBanner;
      const key=[b?.id,b?.phase,b?.index,!!cut,game.battleState.totalCardsPlayed].join('/');
      const ms=performance.now()-start;
      if(key!==prev) {
        prev=key;
        __cold.changes.push({ms,uid:b?.cast?.deityId,skill:b?.cast?.skillName,phase:b?.phase,
          card:game.battleState.totalCardsPlayed,cut:!!cut});
      }
      if(ms>=seconds*1000||game.battleResult){
        performance.mark('cold-stop');
        __cold.done=true;
      } else requestAnimationFrame(inspect);
    };
    requestAnimationFrame(inspect);
    return ret;
  };
}"""


def main():
    cli=argparse.ArgumentParser()
    cli.add_argument('--web',default='dist')
    cli.add_argument('--name',required=True)
    cli.add_argument('--cast')
    cli.add_argument('--seconds',type=int,default=15)
    cli.add_argument('--speed',type=int,choices=(1,2,3),default=1)
    args=cli.parse_args()
    if not all(re.fullmatch('[A-Za-z0-9_-]+',k) for k in [args.name,args.cast or 'fresh']):
        raise ValueError('Invalid folder name')
    web=(ROOT/args.web).resolve()
    digest=verify_web(web)
    out=OUTPUT/args.name
    out.mkdir(parents=True,exist_ok=False)
    cast=json.loads((OUTPUT/args.cast/'cast.json').read_text(encoding='utf-8')) if args.cast else {'stage':'1-1','seed':2719}
    cfg=dict(autoPlayCards=True,quality='high',battleSpeed=args.speed,muted=False,reducedMotion=False,skipUltCutscene=False)
    errors=[]
    with local_web(web) as origin,sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-webgl','--ignore-gpu-blocklist'])
        try:
            ctx=browser.new_context(viewport={'width':WIDTH,'height':HEIGHT},locale='zh-CN',device_scale_factor=1,
                                    service_workers='block',accept_downloads=False)
            ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
            page=ctx.new_page()
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.on('console',lambda m:errors.append(m.text[:220]) if m.type=='error' else None)
            for k,v in [('mythborne_settings_v1',cfg),('mythborne_save_v1_slot_0',cast.get('save'))]:
                if v is not None:
                    page.add_init_script(f"if(location.origin==={json.dumps(origin)})localStorage.setItem('{k}',{json.dumps(json.dumps(v))})")
            session=browser.new_browser_cdp_session()
            page.goto(origin,wait_until='domcontentloaded')
            page.wait_for_function(READY)
            page.locator('[data-nav=campaign]').first.click()
            page.wait_for_function(SOUND_READY)
            page.evaluate("() => document.fonts.ready.then(()=>true)")
            if args.cast:
                select_stage(page,cast['stage'])
            page.wait_for_timeout(900)
            page.evaluate(START,dict(seed=cast['seed'],seconds=args.seconds))
            trace=out/'focus.json.gz'
            begin(session,CATEGORIES)
            page.wait_for_timeout(350)
            page.locator('#btn-launch-battle').click()
            page.mouse.move(1,1)
            page.wait_for_function("window.__cold.done",polling=60,timeout=(args.seconds+20)*1000)
            page.wait_for_timeout(300)
            end(page,session,trace)
            log=page.evaluate("""()=>({changes:__cold.changes,
              resources:performance.getEntriesByType('resource').map(e=>({name:e.name.split('/').at(-1),
                ms:e.startTime-performance.getEntriesByName('cold-launch')[0].startTime,dt:e.duration}))})""")
            page.screenshot(path=out/'end.png')
        finally:
            browser.close()
    with gzip.open(trace,'rt',encoding='utf-8') as f:
        events=json.load(f)['traceEvents']
    points=[e for e in events if e.get('name')=='Display::FrameDisplayed']
    if not points or len({e['pid'] for e in points})!=1 or verify_web(web)!=digest or errors:
        raise RuntimeError(f'Invalid cold replay {errors}')
    pts=np.unique([e['ts'] for e in points])
    start,stop=(next(e['ts'] for e in events if e.get('name')==tag) for tag in ('cold-launch','cold-stop'))
    i=int(np.searchsorted(pts,start,side='right'))-1
    j=int(np.searchsorted(pts,stop,side='left'))
    assert 0<=i<j<len(pts)
    times=(pts[i:j+1]-start)/1000
    dt=np.diff(times)
    gaps=[]
    for idx in np.argsort(-dt):
        if dt[idx]<16.666:break
        gaps.append(dict(ms=times[idx],dt=dt[idx],state=next((r for r in reversed(log['changes']) if r['ms']<=times[idx]+2),None)))
    write(out/'focus.json',dict(**log,gaps=gaps,summary=summarize(dt),options=vars(args),buildSha256=digest,seed=cast['seed']))
    print([(round(float(r['ms'])),round(float(r['dt']),1),(r['state'] or {}).get('skill')) for r in gaps][:14],flush=True)


if __name__=='__main__':
    main()
