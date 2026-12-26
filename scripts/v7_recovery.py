"""Check battle load retries and context restoration on the release build."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
from v3_film import local_web

with local_web(Path(sys.argv[1]).resolve()) as origin,sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',args=['--enable-webgl','--ignore-gpu-blocklist'])
    p=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.add_init_script("""localStorage.setItem('mythborne_settings_v1',JSON.stringify({quality:'high',autoPlayCards:false}))""")
    failed=[]
    def fail(route):
        failed.append(True)
        route.abort()
    route='**/ui/brushfire.webp'
    p.route(route,fail)
    p.goto(origin)
    p.wait_for_function('window.__MYTHBORNE__?.gl?.isReady()')
    p.evaluate('window.a=__MYTHBORNE__;true')
    p.locator('[data-nav=campaign]:visible').first.click()
    p.locator('#btn-launch-battle:visible').click()
    p.get_by_text('战场载入失败，请重试').first.wait_for()
    assert failed and p.evaluate("a.screen==='campaign' && a.save.totalBattles===0")
    p.unroute(route,fail)
    p.locator('#btn-launch-battle:visible').click()
    p.wait_for_function("a.screen==='battle' && a.gl.battleAssetsLoaded && !a.arrival.active")
    p.locator('#btn-execute-arena').click()
    p.wait_for_function('!!a.choreo.action')
    p.evaluate("""() => {
      const gl=a.gl.gl;
      window.lost=gl.getExtension('WEBGL_lose_context');
      window.snap=()=>[a.battleTime,a.choreo.action?.time,a.battleState.round,a.battleState.rngState,a.save.totalBattles];
      window.checks=[];
      const tick=a.updateState.bind(a);
      a.updateState=(...args)=>{if(!a.gl.battleAssetsLoaded)checks.push(snap());return tick(...args)};
      lost.loseContext()
    }""")
    p.wait_for_function('a.gl.contextLost && document.querySelector("#opening").open')
    frozen=p.evaluate('snap()')
    p.wait_for_timeout(400)
    assert frozen==p.evaluate('snap()')
    p.evaluate('lost.restoreContext()')
    p.wait_for_function('a.gl.isReady() && a.gl.battleAssetsLoaded && !document.querySelector("#opening").open',timeout=60000)
    p.wait_for_function('t=>a.battleTime>t+300',arg=frozen[0])
    after=p.evaluate('({ticks:checks.length,gl:a.gl.gl.getError(),battles:a.save.totalBattles,ready:a.gl.battleProgramsReady})')
    print('retry, restore',after,errors)
    assert after==dict(ticks=0,gl=0,battles=1,ready=True) and not errors
    b.close()
