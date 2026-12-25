"""Run the verified, extracted offline edition with all network connectivity disabled."""
import argparse
import json
from pathlib import Path
from time import monotonic
from playwright.sync_api import sync_playwright


def run(folder: Path, browser: str, executable: Path | None = None):
    origin=(folder/'offline/index.html').resolve().as_uri()
    out=folder/f'check-{browser}'
    out.mkdir(exist_ok=True)
    issues=[]
    requests=[]
    with sync_playwright() as pw:
        engine=pw.chromium.launch(channel=None if browser=='chromium' else browser, headless=True,
                                  executable_path=executable, args=['--enable-webgl','--ignore-gpu-blocklist'])
        ctx=engine.new_context(offline=True,viewport={'width':1366,'height':768})
        p=ctx.new_page()
        p.set_default_timeout(60000)
        p.on("pageerror",lambda e: issues.append(str(e)[:400]))
        p.on("console",lambda m: issues.append(m.text[:400]) if m.type=='error' else None)
        p.on("request",lambda q: requests.append(q.url[:180]) if not q.url.startswith(('data:','blob:')) else None)

        def click(selector):
            p.locator(selector+':visible').first.click()

        # Playwright's wait_for_function uses eval inside the page. The
        # standalone edition does not enable that in its content policy.
        def observe(expr):
            end=monotonic()+60
            while not p.evaluate(expr):
                if monotonic()>end:
                    raise TimeoutError(expr)
                p.wait_for_timeout(75)

        def ready():
            observe("window.__MYTHBORNE__?.gl?.isReady() && !document.querySelector('#opening').open")
            p.evaluate("window.a=window.__MYTHBORNE__;void 0")

        try:
            p.goto(origin)
            ready()
            p.screenshot(path=out/'title.png')
            click('[data-open-modal=settings]')
            click('[data-pref-speed="3"]')
            click('[data-close-modal]')
            observe("a.sound.getBgmMode()==='audio'&&a.sound.buffers.size===24&&a.sound.legends?.duration>=45.7")
            observe("a.sound.currentBgmUrl.endsWith('/bgm_menu.m4a') && a.sound.currentBgmSource.loop")
            click('[data-nav=campaign]')
            p.wait_for_timeout(450)
            p.screenshot(path=out/'formation.png')
            click('#btn-launch-battle')
            observe("a.sound.currentBgmUrl?.endsWith('/bgm_battle.m4a') && a.sound.currentBgmSource.loop")
            p.wait_for_timeout(1400)
            p.screenshot(path=out/'battle.png')
            p.locator('.settlement').wait_for(timeout=110000)
            p.wait_for_timeout(900)
            observe("a.sound.currentBgmUrl?.endsWith('/bgm_menu.m4a') && a.sound.bgmBuffers.size===2")
            p.screenshot(path=out/'result.png')
            game=p.evaluate("""() => ({
                gl:a.gl.gl.getError(), bgm:a.sound.getBgmMode(), samples:a.sound.buffers.size, victory:a.save.totalWins,
                battles:a.save.totalBattles, round:a.battleResult.report.rounds, coldMs:a.coldStartMs,
                fonts:[...document.fonts].map(f=>[f.family,f.status])
            })""")
            assert game['victory']==game['battles']==1 and game['gl']==0
            assert any(status=='loaded' for _, status in game['fonts']), game['fonts']
            click('[data-result-next]')
            assert p.evaluate('a.campaign.selection==="1-2"')
            p.reload()
            ready()
            assert p.evaluate('a.save.totalWins===1 && a.save.totalBattles===1 && a.settings.battleSpeed===3')
            result={'browser':browser,'version':engine.version,'requests':len(requests),'game':game,
                    'errors':issues,'external':[q for q in requests if q!=origin]}
            (out/'report.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
            print(result)
            assert not issues and not result['external']
        except Exception:
            print('errors',issues[:5],'requests',requests[:8])
            p.screenshot(path=out/'error.png')
            raise
        finally:
            engine.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory',type=Path,help='directory created by package_offline.py')
    parser.add_argument('--browser',choices=('chrome','msedge','chromium'),default='chrome')
    parser.add_argument('--executable',type=Path,help='Optional installed Chromium binary for --browser chromium')
    args=parser.parse_args()
    if args.executable and (args.browser!='chromium' or not args.executable.is_file()):
        parser.error('Use --browser chromium with a Chromium executable')
    run(args.directory,args.browser,args.executable)
