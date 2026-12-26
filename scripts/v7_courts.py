"""Review the player-facing menu path, never touching an existing slot."""
from pathlib import Path
import argparse, json
from contextlib import nullcontext
from v3_film import local_web, sync_playwright

def walk(b,origin,out,w,h):
    out.mkdir(parents=True,exist_ok=True)
    tap=w<=480
    c=b.new_context(viewport=dict(width=w,height=h),is_mobile=tap,has_touch=tap,device_scale_factor=1,locale='zh-CN')
    p=c.new_page()
    p.set_default_timeout(9000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    p.goto(origin,wait_until='domcontentloaded')
    p.wait_for_function("window.__MYTHBORNE__?.gl.isReady() && !document.querySelector('#opening')?.open")
    def click(q):
        e=p.locator(q+':visible').first
        (e.tap if tap else e.click)()
    findings={}
    def grab(name):
        p.wait_for_timeout(645)
        p.screenshot(path=out/(name+'.jpg'),quality=93)
        findings[name]=p.evaluate("""() => [...document.querySelectorAll('button, label, select,h2, h3')].filter(n=>{
          const r=n.getBoundingClientRect()
          return r.width && r.height && (n.scrollWidth>n.clientWidth+4 && getComputedStyle(n).overflowX==='hidden' ||
            r.x< -2 || r.right>innerWidth+2) && r.y<innerHeight && r.bottom>0
        }).map(e=>[e.className,e.innerText.slice(0,24),e.scrollWidth-e.clientWidth])""")
    try:
        p.wait_for_timeout(800)
        grab('01-home')
        click('[data-open-modal=settings]')
        grab('02-settings')
        auto=p.locator('#set-auto')
        assert auto.is_checked() and p.locator('[data-pref-speed="1"]').get_attribute('aria-pressed')=='true'
        for speed in [3,2,1]:
            click(f'[data-pref-speed="{speed}"]')
            assert auto.is_checked()
            assert p.locator(f'[data-pref-speed="{speed}"]').get_attribute('aria-pressed')=='true'
        click('#set-auto')
        assert not auto.is_checked() and '开始演武' in p.locator('#hint-auto').inner_text()
        click('#set-auto')
        assert auto.is_checked() and '自动选牌' in p.locator('#hint-auto').inner_text()
        click('#set-skip-ult')
        assert '略过' in p.locator('[data-speed-note]').inner_text()
        click('#set-skip-ult')
        if p.locator('[data-pref-pane=war]').is_visible():
            for pane in ['sound','picture','war']:
                click('[data-pref-pane='+pane+']')
                assert p.locator('[data-pref-pane='+pane+']').get_attribute('aria-pressed')=='true'
                if pane!='war': grab('02-'+pane)
        click('[data-manage]')
        grab('03-slots')
        click('[data-close-modal]')
        click('[data-nav=roster]')
        grab('04-list')
        click('.specimen')
        grab('05-details')
        click('[data-book-tab=grow]')
        grab('06-grow')
        if tap:click('[data-book=back]')
        click('[data-nav=treasures]')
        grab('07-treasures')
        click('.specimen')
        grab('08-forge')
        if tap:click('[data-book=back]')
        click('[data-nav=packs]')
        grab('09-packs')
        click('[data-pack-mode=treasure]')
        grab('10-chest')
        click('[data-nav=campaign]')
        grab('11-expedition')
        assert not errors, errors
        assert not any(findings.values()), findings
    except Exception:
        print(p.locator('body').inner_text()[:320],flush=True)
        raise
    finally:
        (out/'report.json').write_text(json.dumps(dict(findings=findings,errors=errors),ensure_ascii=False,indent=1),encoding='utf8')
        print(out,len(findings),errors,flush=True)
        c.close()

if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('web')
    cli.add_argument('out',type=Path)
    cli.add_argument('--sizes',default='1440x810,390x844')
    opt=cli.parse_args()
    with (nullcontext(opt.web) if opt.web.startswith('http://127.0.0.1:') else local_web(Path(opt.web).resolve())) as origin, sync_playwright() as pw:
        b=pw.chromium.launch(channel='chrome',args=['--enable-webgl','--ignore-gpu-blocklist'])
        for size in opt.sizes.split(','):
            walk(b,origin,opt.out/size,*map(int,size.split('x')))
        b.close()
