"""Exercise the optional offline viewing room in Chromium, including real video seeks."""
import argparse
import json
from pathlib import Path
import re
from urllib.parse import unquote, urlparse
from urllib.request import url2pathname

from playwright.sync_api import sync_playwright
from v3_projection import digest

MEDIA=Path(__file__).resolve().parents[1]/'output/v3'
SIZES=[(1600,900),(1440,810),(1366,768),(1024,768),(768,1024),(390,844),(320,568),(568,320)]
OBSERVE="""
  document.addEventListener('DOMContentLoaded',()=>{
    const v=document.querySelector('#movie')
    if(!v)return
    function sample(t,f){
      window.decoded={t:f.mediaTime,n:f.presentedFrames,src:v.currentSrc}
      v.requestVideoFrameCallback(sample)
    }
    v.requestVideoFrameCallback(sample)
  })
"""


def check(page,out,report):
    p=page
    p.set_default_timeout(8500)
    p.add_init_script(OBSERVE)
    p.goto((MEDIA/'index.html').resolve().as_uri())
    p.evaluate('document.fonts.ready.then(()=>true)')
    p.wait_for_function('movie.readyState>=1 && movie.videoWidth===1920')
    p.wait_for_function("document.querySelector('#launch').getBoundingClientRect().width>100")
    assert p.evaluate("[...document.fonts].every(f=>f.status==='loaded')")
    assert p.locator('#reels button').count()==10
    assert p.locator('#cast-list button').count()==26
    assert p.locator('#cast-list i').evaluate_all("""nodes=>nodes.every(i=>
        getComputedStyle(i).backgroundImage.includes('cards_atlas.png')&&i.style.backgroundSize.includes('%')
    )""")
    data=p.evaluate("""()=>desk.films.map(f=>({
        name:f.name, duration:f.duration, chapters:f.chapters, moves:f.moves.length,
        frames:f.frames.length, poster:f.poster, build:f.build
    }))""")

    def shot(name):
        p.wait_for_timeout(180)
        p.screenshot(path=out/(name+'.png'))

    def verify_width():
        widths=p.evaluate("""()=>[innerWidth,document.documentElement.scrollWidth,
          Math.max(...[...document.querySelectorAll('#reels button,#rates button,#frames button,#raw,#toggle')]
          .map(e=>e.getBoundingClientRect().right))]""")
        assert max(widths)<=widths[0]+1,widths

    def loaded(container):
        p.locator(container).evaluate("""e=>Promise.all([...e.querySelectorAll('img')].map(i=>{
          i.loading='eager'
          return i.decode().then(()=>i.naturalWidth)
        }))""")

    def seek(t):
        p.wait_for_function("""t=>movie.readyState>=2&&!movie.seeking&&!movie.error&&
          window.decoded?.src===movie.currentSrc && decoded.t>=t-.32&&decoded.t<t+.72""",arg=t)
        p.evaluate('movie.pause()')
        return p.evaluate("decoded.t")

    def mode(name):
        p.locator(f'[data-device="{name}"]').click()

    for w,h in SIZES:
        p.set_viewport_size(dict(width=w,height=h))
        p.evaluate('scrollTo(0,0)')
        shot(str(w))
        verify_width()
        report['layouts'].append(p.evaluate("""()=>({
          width:innerWidth,height:innerHeight,body:document.documentElement.scrollWidth,
          playBottom:document.querySelector('#ahead').getBoundingClientRect().bottom
        })"""))

    p.set_viewport_size(dict(width=1600,height=900))
    p.evaluate('scrollTo(0,0)')
    p.locator('#launch').click()
    p.wait_for_function('movie.currentTime>.24&&movie.readyState>=2')
    p.locator('#toggle').click()
    assert p.evaluate('movie.paused&&!movie.controls&&launch.hidden')
    p.locator('#volume').click()
    p.wait_for_function('movie.muted')
    p.locator('#volume').click()
    p.wait_for_function('!movie.muted')
    p.locator('#scrub').press('End')
    p.wait_for_function('movie.currentTime>current.duration-1')
    p.locator('#scrub').press('Home')
    p.wait_for_function('movie.currentTime<.1')
    if p.evaluate('document.fullscreenEnabled'):
        p.locator('#enlarge').click()
        p.wait_for_function('document.fullscreenElement===movie&&movie.controls')
        p.evaluate('document.exitFullscreen()')
        p.wait_for_function('!document.fullscreenElement&&!movie.controls')
    for n,take in enumerate(data):
        p.locator('#reels button').nth(n).click()
        p.wait_for_function('name=>movie.currentSrc.endsWith(name+"/view.webm") && movie.readyState>=1',arg=take['name'])
        assert p.evaluate('Math.abs(movie.duration-current.duration)<.1')
        assert p.evaluate('movie.videoWidth===1920&&movie.videoHeight===1080&&movie.playbackRate===1')
        assert p.locator('#reels button[aria-pressed=true]').count()==1
        p.evaluate("new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(true);i.onerror=no;i.src=movie.poster})")
        p.evaluate('scrollTo(0,0)')
        shot(take['name']+'-cover')
        p.locator('#rates [data-rate=".25"]').click()
        p.wait_for_function('movie.playbackRate===.25')
        save=p.locator('#cast-save')
        if take['name'] in ('storm','flame','west','stars'):
            with p.expect_download() as event:
                save.click()
            sample=json.loads(event.value.path().read_text(encoding='utf8'))
            fixture=json.loads((MEDIA/'films'/take['name']/'fixture.json').read_text(encoding='utf8'))
            assert sample==fixture['save']
        else:
            assert save.is_hidden()
        samples=[]
        for j,(t,label) in enumerate(take['chapters']):
            row=p.locator('#chapters button').nth(j)
            assert label in row.inner_text(),label
            row.click()
            at=seek(t)
            samples.append([label,t,at])
            if '擎天一棒' in label or '玉碟对照' in label or '十级' in label:
                shot(take['name']+'-chapter')
        if take['moves']:
            p.locator('#show-moves').click()
            assert p.locator('#chapters button').count()==take['moves']
            pick=p.locator('#chapters button').nth(take['moves']//2)
            at=p.evaluate('current.moves[Math.floor(current.moves.length/2)][0]')
            pick.click()
            seek(at)
            if take['name']=='wukong-legend':
                shot('actions')
            p.locator('#show-impacts').click()
            assert p.locator('#impact-note').is_visible()
            target=p.evaluate("""()=>{
              const impact=current.impacts.findIndex(v=>v[3]===54370)
              return impact>=0?impact:Math.floor(current.impacts.length/2)
            }""")
            hit=p.evaluate('i=>current.impacts[i]',target)
            row=p.locator('#chapters button').nth(target)
            assert hit[2] in row.inner_text()
            row.click()
            p.wait_for_function('t=>movie.paused && !movie.seeking && Math.abs(decoded.t-t)<.004',arg=hit[0])
            if take['name']=='final-trio':
                assert '牛魔王' in hit[2] and '3,654' in hit[1]
                shot('contact')
            report.setdefault('hits',{})[take['name']]=hit
            p.locator('#show-story').click()
        else:
            assert p.locator('#catalogue').is_hidden()
        # Check both presentation time and the decoded frame on two actual steps.
        p.evaluate('movie.pause();movie.currentTime=2.1')
        seek(2.1)
        frame=p.evaluate('current.frames.findLastIndex(t=>t<=2100)')
        for key,where in [('ahead',frame+1),('back',frame)]:
            aim=p.evaluate('i=>current.frames[i]/1000',where)
            p.locator('#'+key).click()
            p.wait_for_function("""i=>!movie.seeking&&movie.paused&&movie.currentTime*1000>=current.frames[i]
              &&movie.currentTime*1000<current.frames[i+1]""",arg=where)
            try:
                p.wait_for_function('t=>Math.abs(decoded.t-t)<.004',arg=aim,timeout=3500)
            except Exception:
                print(take['name'],key,aim,p.evaluate('[movie.currentTime, decoded, movie.readyState]'),flush=True)
                raise
        report['takes'][take['name']]=dict(samples=samples,moves=take['moves'],step=True,frames=take['frames'])
        print(take['name'],len(samples),'chapter seeks',take['moves'],'moves',flush=True)

    heroes=p.evaluate('desk.heroes')
    assert len({h['id'] for h in heroes})==26
    report['heroes']=[]
    for j,hero in enumerate(heroes):
        card=p.locator('#cast-list button').nth(j)
        assert hero['who']==card.inner_text().strip()
        assert hero['move'] in card.get_attribute('title')
        card.click()
        take=data[hero['film']]
        p.wait_for_function('name=>movie.currentSrc.endsWith(name+"/view.webm") && movie.readyState>=1',arg=take['name'])
        decoded=seek(hero['time'])
        assert p.locator('#show-moves[aria-pressed=true]').count()==1
        assert card.get_attribute('aria-current')=='true'
        assert p.evaluate("() => movie.getBoundingClientRect().top < 48")
        report['heroes'].append(dict(id=hero['id'],move=hero['move'],film=take['name'],at=hero['time'],decoded=decoded))
    print('heroes',len(heroes),flush=True)
    if p.evaluate('!!desk.dual'):
        p.locator('#dual').evaluate('e=>e.scrollIntoView()')
        p.wait_for_function('wide.readyState>=2&&narrow.readyState>=2')
        assert p.evaluate('[wide.videoWidth,wide.videoHeight,narrow.videoWidth,narrow.videoHeight]')==[1920,1080,780,1688]
        marks=p.evaluate("desk.dual.marks")
        assert p.locator('#cues button').count()==len(marks)==10
        report['dual']=[]
        for i,(label,a,b) in enumerate(marks):
            p.locator('#cues button').nth(i).click()
            p.wait_for_function("""([a,b])=>[wide,narrow].every((v,i)=>v.paused&&!v.seeking&&
              !v.error&&v.readyState>=2&&Math.abs(v.currentTime-[a,b][i])<.002)""",arg=[a,b])
            assert label in p.locator('#cross-status').inner_text()
            if i in (2,5,7,8):
                shot('paired-'+str(i))
            report['dual'].append([label,a,b])
        p.locator('#duo-start').click()
        p.wait_for_function("wide.currentTime>.27&&narrow.currentTime>.27&&!wide.paused&&!narrow.paused")
        assert p.evaluate("!wide.muted&&narrow.muted&&movie.paused")
        p.locator('#duo-play').click()
        assert p.evaluate("wide.paused&&narrow.paused")
        p.set_viewport_size(dict(width=390,height=844))
        p.locator('#dual').evaluate("e=>e.scrollIntoView()")
        p.locator('#cues button').nth(7).click()
        p.wait_for_function('!wide.seeking&&!narrow.seeking')
        verify_width()
        shot('paired-narrow')
        p.set_viewport_size(dict(width=1600,height=900))

    for k in ('heroes','compare','studio','archive','examples','deliver'):
        p.locator('#'+k).evaluate("e=>e.scrollIntoView()")
        shot(k)
    for d in ('desktop','mobile'):
        mode(d)
        p.locator('#wipe-button').click()
        for i in range(p.locator('#pairs button').count()):
            p.locator('#pairs button').nth(i).click()
            single=d=='mobile' and i==9
            if single:
                assert p.locator('#wipe-button').is_disabled()
                assert p.locator('#screens .open').count()==1
                loaded('#screens')
                continue
            assert p.locator('#wipe').is_visible()
            loaded('#wipe')
            assert p.evaluate("""()=>['wipe-a','wipe-b'].every(k=>el(k).naturalWidth===(
              device==='desktop'?1440:390))""")
            if i==0:
                p.locator('#wipe-position').press('ArrowRight')
                assert p.locator('#wipe-position').input_value()=='51'
                p.locator('#only-b').click()
                assert p.locator('#wipe-position').input_value()=='0'
                p.locator('#half').click()
                p.locator('#compare').evaluate('e=>e.scrollIntoView()')
                shot('wipe-'+d)
        p.locator('#pairs button').first.click()
        p.locator('#wipe-button').click()
        loaded('#screens')
        p.locator('#screens .open').first.click()
        p.keyboard.press('ArrowRight')
        p.evaluate('el("full").decode()')
        assert '/screens/' in p.locator('#full').get_attribute('src')
        p.locator('#zoom').click()
        assert p.locator('dialog.zoom:visible').count()==1
        p.keyboard.press('Escape')
        p.locator('dialog').wait_for(state='hidden')
        verify_width()
    for i in range(p.locator('#plans button').count()):
        p.locator('#plans button').nth(i).click()
        loaded('#studies')
        if i==2:
            p.locator('#studio').evaluate('e=>e.scrollIntoView()')
            shot('study-strike')
    loaded('#art')
    report['plates']=p.locator('#art .open').count()
    loaded('#saves')
    for j,meta in enumerate(p.evaluate('desk.examples')):
        with p.expect_download() as event:
            p.locator('#saves a').nth(j).click()
        assert digest(event.value.path())==meta['sha256']
    report['saves']=7
    with p.expect_download(timeout=16000) as archive:
        p.locator('#download').click()
    assert digest(archive.value.path())==p.evaluate('desk.sha')
    report['archive']=archive.value.suggested_filename
    urls=p.locator('a[href]').evaluate_all('nodes=>nodes.map(a=>a.href)')
    for link in urls:
        url=urlparse(link)
        path=Path(url2pathname(url.path))
        assert url.scheme=='file' and path.is_relative_to(MEDIA) and path.is_file(),unquote(link)
    for w,h in [(390,844),(320,568),(568,320)]:
        p.set_viewport_size(dict(width=w,height=h))
        p.locator('#heroes').evaluate('e=>e.scrollIntoView()')
        shot('heroes-'+str(w))
        if w==390:
            p.locator('#cast-list button').first.click()
            seek(heroes[0]['time'])
            verify_width()
        mode('mobile')
        p.locator('#pairs button').nth(5).click()
        p.locator('#compare').evaluate('e=>e.scrollIntoView()')
        shot('compare-'+str(w))
        p.locator('#screens .open').last.click()
        p.evaluate("el('full').decode()")
        shot('large-'+str(w))
        p.locator('#close').click()
        p.locator('#lightbox').wait_for(state='hidden')
        verify_width()
    report['links']=len(urls)
    assert not report['errors'],report['errors'][:4]


def main(name):
    out=MEDIA/name
    out.mkdir(exist_ok=False)
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel='chrome',headless=True)
        ctx=b.new_context(offline=True,viewport=dict(width=1600,height=900),accept_downloads=True,locale='zh-CN')
        page=ctx.new_page()
        report=dict(browser=b.version,layouts=[],takes={},errors=[])
        errors=report['errors']
        page.on('pageerror',lambda err:errors.append(str(err)[:280]))
        page.on('console',lambda msg:errors.append(msg.text[:260]) if msg.type=='error' else None)
        page.on('request',lambda req:errors.append(req.url[:180]) if not req.url.startswith(('file:','data:','blob:')) else None)
        try:
            check(page,out,report)
        except Exception as exc:
            report['failure']=str(exc)[:650]
            print(json.dumps(errors[:5],ensure_ascii=False))
            page.screenshot(path=out/'stopped.png')
            raise
        finally:
            (out/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8')
            b.close()
        print('Verified offline',len(report['layouts']),'viewports',report['links'],'local links')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--name',required=True)
    args=parser.parse_args()
    if not re.fullmatch('[A-Za-z0-9_-]+',args.name):
        parser.error('Choose a new directory')
    main(args.name)
