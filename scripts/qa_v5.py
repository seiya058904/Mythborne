"""Verify the public V5 exhibition save through the game UI in private Chrome.
python -X utf8 scripts/qa_v5.py --web dist --out output/v5/review
"""
import argparse
import json
from contextlib import nullcontext
from pathlib import Path

from playwright.sync_api import sync_playwright
from v3_film import local_web

SAVE = Path(__file__).resolve().parents[1] / 'docs/Mythborne-V5-Endgame.json'
READY = "window.__MYTHBORNE__?.gl?.isReady() && !document.querySelector('#opening')?.open"


def exercise(page, url, out, size, exhibition=SAVE):
    def click(selector):
        btn = page.locator(selector + ':visible').first
        if page.viewport_size['width'] < 960:
            btn.tap()
        else:
            btn.click()

    def frame(scene):
        page.wait_for_timeout(350)
        page.screenshot(path=out / f'{size}-{scene}.jpg', quality=91)

    def value(expr):
        return page.evaluate(f'window.__MYTHBORNE__.save.{expr}')

    def slots():
        click('[data-open-modal=settings]')
        click('[data-manage]')

    def picker():
        assert '空白存档' in page.locator('.profile').nth(1).inner_text()
        with page.expect_file_chooser() as chooser:
            click('[data-import="1"]')
        chooser.value.set_files(exhibition)
        page.wait_for_selector('[data-accept]')

    page.goto(url, wait_until='domcontentloaded', timeout=90000)
    page.wait_for_function(READY, timeout=90000)
    assert value('version') == 5
    slots()
    picker()
    click('[data-abandon]')
    assert value('slotIndex') == 0
    picker()
    frame('import')
    click('[data-accept]')
    page.wait_for_function('window.__MYTHBORNE__.save.slotIndex===1')
    assert value('daoSource') == 99
    frame('home')
    click('[data-nav=roster]')
    frame('book')
    sizes = page.locator('.specimen.enlightened .cameo').evaluate_all(
        'els=>els.map(e=>[e.clientWidth,e.clientHeight,!!e.querySelector(".artwork")])')
    assert len(sizes) == 23 and all(w > 20 and h > 20 and art for w,h,art in sizes), sizes
    assert '99' in page.locator('.dao-stock').inner_text()
    click('[data-candidate=laojun]')
    click('[data-book-tab=grow]')
    frame('master')
    click('[data-destiny=laojun]')
    frame('rite')
    first = page.locator('[data-rite-act=next]').bounding_box()
    click('[data-rite-act=next]')
    assert '确认消耗 4 枚' in page.locator('[data-rite-act=next]').inner_text()
    frame('pledge')
    assert '95' in page.locator('.rite-pledge').inner_text()
    assert not page.evaluate("""b => document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)
        ?.closest('[data-rite-act=next]')!=null""", first), 'a second tap would spend Dao Sources'
    click('[data-rite-act=cancel]')
    assert not page.locator('.rite-pledge').is_visible()
    assert not value('roster.laojun.awakened')
    click('[data-rite-act=next]')
    assert value('daoSource') == 99
    click('[data-rite-act=next]')
    page.wait_for_function('window.__MYTHBORNE__.save.roster.laojun.awakened')
    assert value('daoSource') == 95
    page.wait_for_timeout(2850)
    frame('earned')
    click('[data-rite-act=accept]')
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function(READY)
    assert value('roster.laojun.awakened') and value('daoSource') == 95
    slots()
    with page.expect_download() as download:
        click('[data-export="1"]')
    exported=json.loads(download.value.path().read_text(encoding='utf-8'))
    assert exported['daoSource']==95 and exported['roster']['laojun']['awakened']
    assert exported['presets']==json.loads(exhibition.read_text(encoding='utf-8'))['presets']
    click('[data-close-modal]')
    click('[data-nav=packs]')
    # One controlled free draw verifies the rare-reward UI, not its frequency.
    click('[data-select-deity-pack=primordial]')
    page.evaluate("""() => {
        const rng=Math.random;
        try { Math.random=()=>.005; document.querySelector('#btn-rip-pack').click() }
        finally { Math.random=rng }
    }""")
    click('#btn-reveal-skip')
    page.wait_for_selector('.source-drop')
    assert value('daoSource')==96 and value('freePacks.primordial')==0
    page.wait_for_timeout(920)
    frame('reward')
    click('[data-nav=roster]')
    click('[data-nav=campaign]')
    page.wait_for_selector('.relic-caption')
    page.evaluate('document.fonts.ready')
    frame('campaign')
    # The longest equipped name used to force just one rating below the fold.
    rack = page.locator('.squad-content')
    bounds = rack.evaluate("""board => {
        const ratings = [...board.querySelectorAll('.relic-caption .rating')];
        const bottoms = ratings.map(r => r.getBoundingClientRect().bottom);
        const {left,right} = board.getBoundingClientRect();
        const overflow = [...board.querySelectorAll('.relic-caption, .relic-caption b, .relic-caption .rating')]
            .map(el => {const box=el.getBoundingClientRect();
                        return Math.max(left-box.left,box.right-right,el.scrollWidth-el.clientWidth)});
        return [ratings.length, Math.max(...bottoms)-Math.min(...bottoms),
                Math.max(...overflow), board.scrollHeight-board.clientHeight];
    }""")
    assert bounds[0] == 4 and bounds[1] < 2 and bounds[2] <= 1, bounds
    if size in ['667x375','844x390','1366x768','1920x1080','390x844','1280x720']:
        assert bounds[3] <= 1, bounds
    if bounds[3] > 1:
        rack.locator('.relic-caption').last.scroll_into_view_if_needed()
        assert rack.evaluate('board => board.scrollTop > 0')
        frame('treasures')
    # Observe the first layout synchronously, before the next animation frame.
    page.evaluate("""() => {
        // Use the recorded opening hand. A time-based shuffle may never deploy
        // an array during this check, leaving no banner to compare against.
        const app=window.__MYTHBORNE__;
        const start=app.startBattle.bind(app);
        app.startBattle=(stage)=>start(stage,3201);
        const first = new MutationObserver(() => {
            const plates = [...document.querySelectorAll('.skirmish button.battle-unit-ov')];
            if (!plates.length) return;
            first.disconnect();
            window.initialPlates = plates.map(p => +getComputedStyle(p).opacity);
        });
        first.observe(document.body, {childList:true,subtree:true});
    }""")
    click('#btn-launch-battle')
    plates = page.evaluate('window.initialPlates')
    assert plates and max(plates) == 0, plates
    click('[data-open-modal=settings]')
    assert not page.locator('[data-manage]').count()
    with page.expect_download() as snapshot:
        click('[data-snapshot]')
    current=json.loads(snapshot.value.path().read_text(encoding='utf-8'))
    assert current['daoSource']==96 and current['slotIndex']==1
    click('[data-close-modal]')
    if size in ('667x375','844x390'):
        page.wait_for_selector('.battle-edict')
        frame('opening-array')
        checks = page.evaluate("""() => {
            const edict = document.querySelector('.battle-edict').getBoundingClientRect();
            return [...document.querySelectorAll('.bu-hp-num em')].map(guard => {
                const g=guard.getBoundingClientRect(), hp=guard.previousElementSibling.getBoundingClientRect();
                const plate=guard.closest('.bu-plate').getBoundingClientRect();
                return [Math.abs(hp.y-g.y),plate.left-hp.left,g.right-plate.right,plate.bottom-edict.top];
            });
        }""")
        assert checks and all(max(row) <= 1 for row in checks), checks
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--web', type=Path, default=Path('dist'))
    parser.add_argument('--url')
    parser.add_argument('--save', type=Path, default=SAVE, help='Copy of the V5 exhibition save to verify')
    parser.add_argument('--out', type=Path, required=True)
    parser.add_argument('--sizes',nargs='+', default=['390x844','1366x768','320x568','844x390'])
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=False)
    with sync_playwright() as pw, (nullcontext(args.url) if args.url else local_web(args.web.resolve())) as base:
        browser=pw.chromium.launch(channel='chrome',args=['--enable-webgl','--ignore-gpu-blocklist'])
        for size in args.sizes:
            w,h=map(int,size.split('x'))
            ctx=browser.new_context(viewport=dict(width=w,height=h),has_touch=w<960,is_mobile=w<960,
                                    locale='zh-CN',service_workers='block')
            page=ctx.new_page()
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.on('console',lambda m:errors.append(m.text[:360]) if m.type=='error' else None)
            page.set_default_timeout(11000)
            try:
                exercise(page,base,args.out,size,args.save)
                assert not errors,errors
                print(size,'ok',flush=True)
            except Exception:
                page.screenshot(path=args.out / f'{size}-failure.jpg')
                print(errors,flush=True)
                raise
            finally:
                ctx.close()
        browser.close()
