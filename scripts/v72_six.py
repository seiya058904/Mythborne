"""Paired real-time first round. Six manual ultimates, no planner or second round.
python scripts/v72_six.py six 390,844,1440 3 output/v71/production output/v72/production
"""
import json, sys
from pathlib import Path
from v71_trials import local_web, sync_playwright, VIEWS, PROBE, EXTRA, METRICS, INIT
from v71_metrics import stats
from statistics import median

_, folder, widths, repeats, old, new=sys.argv
dest=Path('output/playwright/v72')/folder
dest.mkdir(parents=True,exist_ok=True)
def run(p,url,w):
    p.add_init_script('('+INIT+')()')
    p.goto(url,wait_until='domcontentloaded')
    p.wait_for_function('firstVisit.ready>0')
    p.evaluate('window.a=__MYTHBORNE__; true')
    def tap(sel):
        el=p.locator(sel+':visible').first
        (el.tap if w<1000 else el.click)()
    tap('[data-open-modal=settings]')
    tap('[data-manage]')
    assert '空白存档' in p.locator('.profile').nth(1).inner_text()
    with p.expect_file_chooser() as chooser:tap('[data-import="1"]')
    chooser.value.set_files('docs/Mythborne-V5-Endgame.json')
    tap('[data-accept]')
    p.wait_for_function('a.save.slotIndex===1')
    tap('[data-nav=campaign]')
    p.wait_for_function('a.gl.battleAssetsLoaded && a.battleMod && a.settlementMod')
    p.evaluate('a.settings.battleSpeed=2; a.battleAutoPlay=false')
    p.evaluate(PROBE,dict(stress=True,profile=False))
    p.evaluate(EXTRA)
    tap('#btn-launch-battle')
    p.wait_for_function("a.screen==='battle' && !a.arrival.active && !a.choreo.isBusy()")
    tap('#btn-execute-arena')
    p.wait_for_function("""results.phases.filter(ph=>ph.kind==="ultimate" && ph.id.startsWith('p_') && ph.end).length>=6""", timeout=80000)
    d=p.evaluate(METRICS)
    r=d['six']=p.evaluate('results')
    phases=[ph for ph in r['phases'] if ph['kind']=='ultimate' and ph['id'].startswith('p_')][:6]
    assert not d['glError'] and d['perf']['qualityTier']=='high' and phases[0]['id'].endswith('leizhenzi')
    for mark,b in [('six',phases[-1]),('lei',phases[0])]:
        rows=[frame for frame in r['frames'] if phases[0]['t']<=frame[0]<=b['end']]
        v=stats([x[1] for x in rows])
        v.update(js95=stats([x[2] for x in rows])['p95'],ms=b['end']-phases[0]['t'])
        d[mark+'Stats']=v
    d['ids']=[ph['id'] for ph in phases]
    return d

with sync_playwright() as pw:
    for w in map(int,widths.split(',')):
        rows=[]
        for i in range(int(repeats)):
            for tag,path in [('old',old),('new',new)][::(-1 if i%2 else 1)]:
                out=dest/f'{tag}-{w}-{i}.json'
                if not out.exists():
                    with local_web(Path(path).resolve()) as url:
                        b=pw.chromium.launch(channel='chrome',args=['--enable-webgl','--ignore-gpu-blocklist'])
                        ctx=b.new_context(viewport={'width':w,'height':VIEWS[w]},is_mobile=w<1000,has_touch=w<1000,
                            device_scale_factor=2 if w<1000 else 1,locale='zh-CN')
                        p=ctx.new_page()
                        errors=[]
                        p.on('pageerror',lambda e: errors.append(str(e)))
                        p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
                        p.on('console',lambda m:errors.append(m.text[:200]) if m.type=='error' else None)
                        if w<1000:ctx.new_cdp_session(p).send('Emulation.setCPUThrottlingRate',dict(rate=4))
                        d=run(p,url,w)
                        d.update(errors=errors,version=b.version,id=tag,width=w)
                        out.write_text(json.dumps(d,ensure_ascii=False),encoding='utf8')
                        b.close()
                d=json.loads(out.read_text(encoding='utf8'))
                assert not d['errors'] and (not rows or rows[0]['ids']==d['ids']),d['errors']
                rows.append(d)
                print(out.name,*[round(d[k+'Stats'][v],1) for k in ('lei','six') for v in ('max','over33','p95')],flush=True)
        for k in ['leiStats','sixStats']:
            print(w,k,{key:[round(median(d[k][key] for d in rows if d['id']==tag),2) for tag in ('old','new')] for key in rows[0][k]},flush=True)
