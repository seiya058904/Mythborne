"""Capture real, full-viewport stills at the two original review sizes.

A new profile visits each route. No game state injection, effects overrides,
animation controls or timer changes. This pass takes screenshots, never FPS.
"""
import argparse
import re
from playwright.sync_api import sync_playwright
from v3_film import ROOT, local_web, verify_web
from v3_film_present import READY, write

LAYOUTS = {'desktop': (1440, 810), 'mobile': (390, 844)}
OBSERVE = """()=>{
  const g=window.__MYTHBORNE__, brief=g.choreo?.brief;
  return {screen:g.screen, total:document.querySelector('[data-squad-total]')?.textContent,
    action:brief?.cast.skillName, phase:brief?.phase, contacts:brief?.delivered.length,
    speed:g.settings.battleSpeed, automatic:g.battleAutoPlay, width:innerWidth, height:innerHeight,
    gl:g.gl.gl.getError(), spill:Math.max(0,document.documentElement.scrollWidth-innerWidth),
    t:Math.round(performance.now())};
}"""


def capture(browser, origin, name, out, log):
    w, h = LAYOUTS[name]
    touch = name == 'mobile'
    ctx = browser.new_context(viewport=dict(width=w,height=h), locale='zh-CN',
                              has_touch=touch, is_mobile=touch, device_scale_factor=1,
                              service_workers='block', accept_downloads=False)
    ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
    p = ctx.new_page()
    p.set_default_timeout(8000)
    p.on('pageerror',lambda e:log['errors'].append(str(e)))
    p.on('console',lambda m:log['errors'].append(m.text[:240]) if m.type=='error' else None)
    p.on('response',lambda r:log['errors'].append(str(r.status)+' '+r.url) if r.status>=400 else None)
    steps = log['layouts'][name] = {}

    def click(q):
        b = p.locator(q+':visible').first
        if touch:
            b.tap()
        else:
            b.click()
            p.mouse.move(1, 1)

    def shot(key, delay=660):
        if delay:
            p.wait_for_timeout(delay)
        state = p.evaluate(OBSERVE)
        steps[key] = state
        print(name, key, state.get('action',''), state.get('phase',''), state.get('total',''), flush=True)
        p.screenshot(path=out/f'{name}-{key}.png')
        assert (state['width'],state['height'])==(w,h), state
        assert not state['gl'] and not state['spill'], state

    try:
        p.goto(origin,wait_until='domcontentloaded',timeout=30000)
        p.wait_for_function(READY,timeout=30000)
        assert p.evaluate('window.__MYTHBORNE__.save.totalBattles===0')
        p.evaluate('document.fonts.ready.then(()=>true)')
        shot('title',1370)
        for key in ('packs','roster','treasures','campaign'):
            click(f'[data-nav={key}]')
            shot(key)
            if key=='roster':
                click('[data-candidate=nezha]')
                shot('detail')
                click('[data-book-tab=grow]')
                shot('preview')
                click('[data-purchase]')
                shot('level',465)
                p.wait_for_timeout(1450)
                shot('learned',0)
        click('[data-camp-tab=deck]')
        shot('deck')
        click('[data-camp-tab=formation]')
        click('#btn-launch-battle')
        shot('battle',660)
        assert steps['battle']['automatic'] and steps['battle']['speed']==1
        p.wait_for_function("""()=>{
          const b=window.__MYTHBORNE__.choreo?.brief;
          return b?.phase==='windup' && !document.querySelector('#action-scroll').hidden;
        }""",timeout=30000)
        shot('windup',20)
        p.wait_for_function("document.querySelector('#action-scroll:not([hidden]) .action-outcome strong')?.textContent",
                            timeout=20000)
        shot('running',90)
        # Some opening formations win without an ultimate. Wait for a real
        # one or settlement without granting energy or skipping the round.
        p.wait_for_function("""()=>{
          const b=window.__MYTHBORNE__.choreo?.brief;
          return (b?.phase==='cut' && b.progress>.40 && b.progress<.66) ||
            document.querySelector('[data-result-companion=sun_wukong]');
        }""",timeout=100000)
        if not p.locator('[data-result-companion=sun_wukong]').count():
            shot('cut',0)
            p.wait_for_function("""()=>{
              const b=window.__MYTHBORNE__.choreo?.brief;
              return (b?.strong && b.delivered.length>0 && b.phase!=='cut') ||
                document.querySelector('[data-result-companion=sun_wukong]');
            }""",timeout=13000)
            if not p.locator('[data-result-companion=sun_wukong]').count():
                shot('contact',135)
        p.wait_for_selector('[data-result-companion=sun_wukong]',timeout=100000)
        shot('result',1860)
        assert p.evaluate('window.__MYTHBORNE__.save.totalWins===1')
        click('[data-result-companion=sun_wukong]')
        shot('recruit')
        click('[data-destiny=sun_wukong]')
        shot('destiny',1340)
        assert not log['errors'],log['errors']
    except Exception as exc:
        log['errors'].append(str(exc)[:560])
        p.screenshot(path=out/f'{name}-interrupted.png')
        raise
    finally:
        ctx.close()


def run(args):
    web=(ROOT/args.web).resolve()
    out=ROOT/'output/v3'/args.name
    log=dict(buildSha256=verify_web(web),errors=[],layouts={})
    out.mkdir(parents=True,exist_ok=False)
    with local_web(web) as origin, sync_playwright() as pw:
        b=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-webgl','--ignore-gpu-blocklist'])
        log['chrome']=b.version
        try:
            for name in LAYOUTS:
                capture(b,origin,name,out,log)
        finally:
            write(out/'index.json',log)
            b.close()
    assert log['buildSha256']==verify_web(web)


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--web',default='output/v3/crown-web')
    cli.add_argument('--name',default='screens')
    args=cli.parse_args()
    if not re.fullmatch('[a-zA-Z0-9_-]+',args.name):
        cli.error('Choose a fresh folder in output/v3')
    run(args)
