"""Exercise the local three-frame studies from the complete screening room."""
import argparse
import json
from pathlib import Path
import re

from playwright.sync_api import sync_playwright


def check(name):
    folder=Path(__file__).resolve().parents[1]/'output/v3/casting'
    book=json.loads((folder/'report.json').read_text(encoding='utf8'))
    out=folder.parent/name
    out.mkdir(exist_ok=False)
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel='chrome',headless=True)
        c=b.new_context(offline=True,has_touch=True,viewport={'width':1440,'height':900})
        p=c.new_page()
        p.set_default_timeout(5500)
        report=dict(sizes=[],movies=[],errors=[])
        errors=report['errors']
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('request',lambda e:errors.append(e.url[:150]) if not e.url.startswith(('file:','data:','blob:')) else None)
        p.on('console',lambda m:errors.append(m.text[:100]) if m.type=='error' else None)
        try:
            p.goto((folder.parent/'index.html').as_uri())
            p.locator('a[href="casting/index.html"]').click()
            p.wait_for_url((folder/'index.html').as_uri())
            client=c.new_cdp_session(p)
            def swipe(x,y,dx,dy):
                for typ,pts in [('touchStart',[dict(x=x,y=y)]),('touchMove',[dict(x=x+dx,y=y+dy)]),('touchEnd',[])]:
                    client.send('Input.dispatchTouchEvent',dict(type=typ,touchPoints=pts))
            p.evaluate('document.fonts.ready.then(()=>true)')
            assert p.locator('section').count()==26
            assert p.locator('.view img').count()==78
            dims=p.locator('.view img').evaluate_all("""nodes=>Promise.all(nodes.map(async i=>{i.loading='eager';await i.decode();return [i.naturalWidth,i.naturalHeight]}))""")
            assert dims==[[1920,1080]]*78
            for w,h in [(1600,900),(1366,768),(1024,768),(768,1024),(568,320),(390,844),(320,568)]:
                p.set_viewport_size(dict(width=w,height=h))
                p.evaluate("scrollTo(0,0)")
                p.screenshot(path=out/f'{w}.jpg',quality=93)
                assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
                p.locator('#jump').select_option("sun_wukong")
                p.locator('#sun_wukong .view').nth(1).click()
                for key,expect in [('ArrowRight','01_2'),('ArrowDown','02_2'),('ArrowLeft','02_1'),('ArrowUp','01_1')]:
                    p.keyboard.press(key)
                    assert expect in p.locator('#full').get_attribute('src')
                if w<=390:
                    box=p.locator('#full').bounding_box()
                    x=round(box['x']+box['width']/2)
                    y=round(box['y']+box['height']/2)
                    for dx,dy,target in [(-62,0,'01_2'),(0,-50,'02_2'),(63,0,'02_1'),(0,54,'01_1'),(12,1,'01_1')]:
                        swipe(x,y,dx,dy)
                        p.wait_for_function("target=>full.src.includes(target)",arg=target)
                p.locator('#full').evaluate("e=>e.decode()")
                p.screenshot(path=out/f'{w}-expanded.jpg',quality=93)
                report["sizes"].append(p.evaluate("""()=>[innerWidth,innerHeight,stage.offsetWidth,stage.offsetHeight,stage.scrollWidth,stage.scrollHeight]"""))
                print(report["sizes"][-1],flush=True)
                p.keyboard.press('Escape')
                p.locator('dialog').wait_for(state='hidden')
            for i,h in enumerate(book):
                if i==4:p.set_viewport_size(dict(width=1440,height=900))
                p.locator('#jump').select_option(h['id'])
                p.locator('#'+h['id']+' .take').click()
                p.wait_for_function("t=>!player.paused && player.readyState>1 && !player.seeking && player.currentTime>t+.025",arg=h['at'])
                actual=p.evaluate("player.currentTime")
                assert p.evaluate("name=>player.currentSrc.includes('/films/'+name+'/view.webm')",h['film'])
                assert actual<h['at']+1.7
                report['movies'].append([h['id'],h['at'],actual])
                if i in [1,9,18]:
                    p.wait_for_timeout(530)
                    p.screenshot(path=out/f'movie-{i}.jpg',quality=92)
                p.locator('#exit').click()
                p.wait_for_function("player.paused&&!player.hasAttribute('src')")
            assert len(report['movies'])==26
            assert not errors,errors
            print(len(report["movies"]),"ok",errors)
        except Exception:
            p.screenshot(path=out/'error.jpg')
            print(errors)
            raise
        finally:
            (out/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8')
            b.close()


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--name',required=True)
    opt=cli.parse_args()
    if not re.fullmatch('[a-zA-Z0-9_-]+',opt.name):
        cli.error('Choose a new directory name')
    check(opt.name)
