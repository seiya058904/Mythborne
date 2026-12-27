"""Repeated UI starts on one save and WebGL context. Run separately from timing tests."""
import argparse
import json
from pathlib import Path
from v3_film import local_web, sync_playwright

READ = """() => ({
  battles:a.save.totalBattles, wins:a.save.totalWins, round:a.battleState.round,
  winner:a.battleResult.winner, rng:a.battleState.rngState,
  heap:performance.memory.usedJSHeapSize, art:a.gl.artworkBytes, textures:a.gl.textures.size,
  recent:a.gl.residentBytes, peak:a.gl.getPerfSnapshot().peakTextureMiB,
  dom:document.getElementsByTagName('*').length, studies:a.presentation.studies.size,
  cards:a.handFan.cards.size, plates:a.battleUnitDomMap.size, stale:document.querySelectorAll('.float-text').length,
  gl:a.gl.gl.getError(), at:performance.now()
})"""

def play(web, out, n):
    assert not out.exists()
    with local_web(web.resolve()) as url, sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome',args=['--enable-webgl','--ignore-gpu-blocklist','--enable-precise-memory-info'])
        ctx=browser.new_context(viewport=dict(width=390,height=844), device_scale_factor=2,
                                is_mobile=True, has_touch=True, locale='zh-CN')
        p=ctx.new_page()
        cdp=ctx.new_cdp_session(p)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('console',lambda m:errors.append(m.text[:200]) if m.type=='error' else None)
        p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
        p.add_init_script("""localStorage.setItem('mythborne_settings_v1',
            JSON.stringify({battleSpeed:3,autoPlayCards:true,quality:'high'}))""")
        p.goto(url,wait_until='domcontentloaded')
        p.wait_for_function("window.__MYTHBORNE__?.gl.isReady()&&!document.querySelector('#opening').open")
        def tap(selector):
            p.locator(selector+':visible').first.tap()
        tap('[data-open-modal=settings]')
        tap('[data-manage]')
        assert '空白存档' in p.locator('.profile').nth(1).inner_text()
        with p.expect_file_chooser() as picker:tap('[data-import="1"]')
        picker.value.set_files('docs/Mythborne-V5-Endgame.json')
        tap('[data-accept]')
        p.wait_for_function('__MYTHBORNE__.save.slotIndex===1')
        tap('[data-nav=campaign]')
        p.wait_for_function('__MYTHBORNE__.gl.battleAssetsLoaded')
        start=p.evaluate("""()=>{
          const a=window.a=__MYTHBORNE__,begin=a.startBattle.bind(a);
          a.startBattle=stage=>begin(stage,3201);
          return a.save.totalBattles
        }""")
        rows=[]
        for i in range(n):
            tap('#btn-launch-battle' if not i else '#btn-retry-battle')
            p.wait_for_function('n=>a.save.totalBattles===n&&!!a.battleResult',arg=start+i+1,timeout=90000)
            # Returning a DOM handle here roots the previous result page in DevTools.
            p.wait_for_function("!!document.querySelector('.settlement')?.offsetWidth")
            p.wait_for_timeout(550)
            data=p.evaluate(READ)
            # Measure retained objects between games only. GC timings are not gameplay timings.
            cdp.send('HeapProfiler.collectGarbage')
            data['retained']=p.evaluate('performance.memory.usedJSHeapSize')
            data['counters']=cdp.send('Memory.getDOMCounters')
            rows.append(data)
            print(i+1,round(data['retained']/2**20,2),data['textures'],data['counters'],errors,flush=True)
            assert data['winner']=='player' and not errors
            assert not any(data[k] for k in ['gl','plates','cards','stale'])
            assert data['recent']<=34*2**20 and data['rng']==rows[0]['rng']
        assert rows[-1]['counters']['nodes'] <= rows[0]['counters']['nodes'] + 120
        assert rows[-1]['counters']['jsEventListeners'] <= rows[0]['counters']['jsEventListeners'] + 2
        p.reload(wait_until='domcontentloaded')
        p.wait_for_function("window.__MYTHBORNE__?.gl.isReady()&&!document.querySelector('#opening').open")
        assert p.evaluate('__MYTHBORNE__.save.totalBattles')==start+n
        out.write_text(json.dumps(dict(version=browser.version,rows=rows,errors=errors,saveReload=True),indent=2),encoding='utf8')
        browser.close()

if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('web',type=Path)
    cli.add_argument('out',type=Path)
    cli.add_argument('--count',type=int,default=12)
    args=cli.parse_args()
    play(args.web,args.out,args.count)
