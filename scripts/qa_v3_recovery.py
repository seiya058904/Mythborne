"""Inspect public startup, blocked asset recovery and real WebGL context restoration."""
import argparse
import re
from playwright.sync_api import sync_playwright
from v3_film import ROOT, verify_web, local_web
from v3_film_present import READY, write

NO_PARALLEL = """
  const originalExtension=WebGL2RenderingContext.prototype.getExtension;
  WebGL2RenderingContext.prototype.getExtension=function(id) {
    if(id==='KHR_parallel_shader_compile')return null;
    return originalExtension.call(this,id);
  };
"""
SIZES=[(1440,810),(320,568),(568,320),(390,844)]


def cold(browser, origin, out, w, h, fallback):
    prefix = ('serial-' if fallback else '')+str(w)+'-'
    page=browser.new_page(viewport=dict(width=w,height=h),locale='zh-CN',device_scale_factor=1,service_workers='block')
    missing=w in (320,568)
    log=dict(width=w,height=h,blocked=[],errors=[],serial=fallback)

    def route(req):
        if req.request.url==origin+'/assets/props_atlas.json' and missing:
            log['blocked'].append(req.request.url)
            req.fulfill(status=404,body='missing')
        elif req.request.url.startswith(origin+'/'):
            req.continue_()
        else:
            log['errors'].append(req.request.url[:150])
            req.abort()

    def shot(label,delay=0):
        if delay:
            page.wait_for_timeout(delay)
        page.screenshot(path=out/(prefix+label+'.png'))

    page.context.route('**/*',route)
    if fallback:
        page.add_init_script(NO_PARALLEL)
    page.on('pageerror',lambda e:log['errors'].append(str(e)[:240]))
    page.set_default_timeout(30000)
    try:
        page.goto(origin,wait_until='domcontentloaded')
        page.wait_for_selector('#opening[open]')
        if missing:
            retry=page.locator('#opening button:visible')
            retry.wait_for()
            log['notice']=page.locator('#opening').inner_text()
            assert log['blocked']
            shot('error',270)
            box=retry.bounding_box()
            assert min(box['x'],box['y'])>=0 and box['x']+box['width']<=w+1 and box['y']+box['height']<=h+1
            missing=False
            retry.click()
        else:
            shot('loading',400)
        page.wait_for_function(READY)
        log['cold']=page.evaluate('window.__MYTHBORNE__.coldStartMs')
        log['extension']=page.evaluate("!!window.__MYTHBORNE__.gl.gl.getExtension('KHR_parallel_shader_compile')")
        assert not fallback or not log['extension']
        shot('title',670)
        page.locator('[data-nav=roster]:visible').first.click()
        shot('stamp',53)
        if w==1440:
            page.wait_for_timeout(730)
            before=page.evaluate('window.__MYTHBORNE__.save')
            page.evaluate("""()=>{
              window.lose=window.__MYTHBORNE__.gl.gl.getExtension('WEBGL_lose_context');
              window.lose.loseContext()
            }""")
            page.wait_for_selector('#opening[open]')
            shot('lost',220)
            page.evaluate('window.lose.restoreContext()')
            page.wait_for_function(READY)
            shot('return',650)
            assert before==page.evaluate('window.__MYTHBORNE__.save')
            assert page.locator('[data-candidate]:visible').count()>0
            log['restored']=True
        log['gl']=page.evaluate('window.__MYTHBORNE__.gl.gl.getError()')
        assert not log['errors'] and not log['gl'], log
        print(prefix,log['cold'],log['extension'],len(log['blocked']),log.get('restored'),flush=True)
    except Exception as exc:
        log['errors'].append(str(exc)[:480])
        shot('interruption')
        raise
    finally:
        write(out/(prefix+'report.json'),log)
        page.close()


def run(args):
    web=(ROOT/args.web).resolve()
    out=ROOT/'output/v3'/args.name
    code=verify_web(web)
    out.mkdir(parents=True,exist_ok=False)
    with local_web(web) as origin, sync_playwright() as pw:
        b=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-webgl','--ignore-gpu-blocklist'])
        try:
            write(out/'input.json',dict(buildSha256=code,chrome=b.version))
            for serial in (False,True):
                for w,h in (SIZES[:2] if serial else SIZES):
                    cold(b,origin,out,w,h,serial)
        finally:
            b.close()


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--web',default='output/v3/gold-web')
    cli.add_argument('--name',default='splash-final')
    args=cli.parse_args()
    if not re.fullmatch('[a-zA-Z0-9_-]+',args.name):
        cli.error('Choose a fresh folder')
    run(args)
