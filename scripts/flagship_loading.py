"""Compare two Vite releases in isolated Chrome processes, alternating A/B then B/A.

Usage: python scripts/flagship_loading.py OLD NEW OUT --repeat 4 --cases idle,rush,browse
Add --cases network for a first battle with 40 ms CDP latency and 6.4 MB/s downlink.
No tracing, GL call interception or screenshots during measurement.
"""
from flagship_trials import metrics, paired
from v71_metrics import stats
from v71_trials import INIT, METRICS

# Restore the normal route through the UI. Observe the first rendered stage,
# arrival and full resource set separately from the shared effects queue.
MARKS = """()=>{
  performance.setResourceTimingBufferSize(1500);
  const d=firstVisit;
  const watch=()=>{
    const a=window.__MYTHBORNE__,g=a?.gl;
    if (g?.battleAssetsLoaded && g.hasRealm(g.firstRealm) && a.battleMod && a.settlementMod) {
      d.prepared=performance.now();
      return;
    }
    requestAnimationFrame(watch);
  };
  requestAnimationFrame(watch);
  document.addEventListener('pointerdown',event=>{
    if(event.target.closest('#btn-launch-battle')) d.down=performance.now();
  },true);
}"""
ENTRY = """()=>{
  const a=window.__MYTHBORNE__, d=firstVisit, start=a.startBattle.bind(a), loop=a.loop.bind(a);
  a.battleAutoPlay=false;
  a.startBattle=stage=>{d.launch=performance.now();return start(stage,3201)};
  a.loop=t=>{
    loop(t);
    if (a.screen==='battle') {
      d.entry??=performance.now();
      if (!a.arrival.active && !a.choreo.isBusy()) {
        d.planning=performance.now();a.loop=loop;
      }
    }
  };
}"""
RESOURCES = """()=>{
  const g=__MYTHBORNE__.gl;
  return {
    sourceBytes:[...g.sources.values()].reduce((n,b)=>n+4*b.width*b.height,0),
    sources:[...g.sources.keys()].sort(), textures:[...g.textures.keys()].sort(),
    realmPairs:g.realmPlainProgs.filter(Boolean).length,
    transfers:performance.getEntriesByType('resource').reduce((s,e)=>s+e.transferSize,0)
  };
}"""


def visit(page, url, w, mode, session):
    mobile=w<1000
    page.add_init_script('('+INIT+')();('+MARKS+')()')
    before=metrics(session)
    page.goto(url,wait_until='domcontentloaded')
    page.wait_for_function('firstVisit.ready>0')
    ready=metrics(session)

    def click(selector):
        el=page.locator(selector+':visible').first
        (el.tap if mobile else el.click)()

    def navigate(name):
        click('[data-nav='+name+']')
        page.wait_for_function('n=>!!firstVisit.views[n]',arg=name)

    if mode=='idle':
        page.wait_for_function('firstVisit.prepared && performance.now()>=firstVisit.ready+2500')
    elif mode=='browse':
        click('[data-open-modal=settings]')
        page.wait_for_function('firstVisit.views.settings')
        page.wait_for_timeout(300)
        click('[data-close-modal]')
        for name in ['roster','treasures','packs','campaign']:
            navigate(name)
            page.wait_for_timeout(320)
        page.wait_for_function('firstVisit.prepared')
    else:
        navigate('campaign')
        page.evaluate(ENTRY)
        click('#btn-launch-battle')
        page.wait_for_function('firstVisit.planning && firstVisit.prepared')
    finish=metrics(session)
    data=page.evaluate(METRICS)
    data.update(page.evaluate(RESOURCES))
    data['thread']={k:[(ready[k]-before[k])*1000,(finish[k]-before[k])*1000]
                    for k in ['ThreadTime','TaskDuration','ScriptDuration','LayoutDuration','RecalcStyleDuration']}
    return data


def summarize(d):
    assert not d['errors'] and d['glError']==0 and d['perf']['qualityTier']=='high',d['errors']
    row=dict(open=d['ready'],prepared=d['prepared'],sourceMiB=d['sourceBytes']/2**20,
             encodedMiB=sum(b for _,_,_,b in d['assets'])/2**20,transferMiB=d['transfers']/2**20,
             texMiB=d['perf']['textureMiB'],peakMiB=d['perf']['peakTextureMiB'],
             cpuOpen=d['thread']['ThreadTime'][0],cpuTotal=d['thread']['ThreadTime'][1])
    if d['mode']=='idle':
        start=d['ready']
        row.update(stats([dt for t,dt in d['frames'] if start<=t<start+2200]))
    if 'entry' in d:
        row.update(launch=d['entry']-d['launch'],press=d['entry']-d['down'],entry=d['entry'],
                   planning=d['planning'])
    row.update({k:v[2] for k,v in d['views'].items()})
    return row


if __name__=='__main__':
    paired(__doc__,visit,summarize,widths='390,1440',cases='idle,rush,browse',extra={'network'},
           keys=('open','prepared','launch','entry','encodedMiB'))
