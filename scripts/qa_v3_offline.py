"""Run the verified, extracted offline edition with all network connectivity disabled."""
import argparse
import json
from pathlib import Path
from playwright.sync_api import sync_playwright


def run(folder: Path, browser: str):
    origin=(folder/'offline/index.html').resolve().as_uri()
    out=folder/f'check-{browser}'
    out.mkdir(exist_ok=True)
    issues=[]
    requests=[]
    with sync_playwright() as pw:
        engine=pw.chromium.launch(channel=browser,headless=True,args=['--enable-webgl','--ignore-gpu-blocklist'])
        ctx=engine.new_context(offline=True,viewport={'width':1366,'height':768})
        p=ctx.new_page()
        p.set_default_timeout(12000)
        p.on("pageerror",lambda e: issues.append(str(e)[:400]))
        p.on("console",lambda m: issues.append(m.text[:400]) if m.type=='error' else None)
        p.on("request",lambda q: requests.append(q.url[:180]) if not q.url.startswith(('data:','blob:')) else None)

        def click(selector):
            p.locator(selector+':visible').first.click()

        def ready():
            p.wait_for_function("window.__MYTHBORNE__?.gl?.isReady() && !document.querySelector('#opening').open")
            p.evaluate("window.a=window.__MYTHBORNE__;void 0")

        try:
            p.goto(origin)
            ready()
            p.screenshot(path=out/'title.png')
            click('[data-open-modal=settings]')
            click('[data-pref-speed="3"]')
            click('[data-close-modal]')
            p.wait_for_function("a.sound.getBgmMode()==='fallback'&&a.sound.buffers.size===24")
            click('[data-nav=campaign]')
            p.wait_for_timeout(450)
            p.screenshot(path=out/'formation.png')
            click('#btn-launch-battle')
            p.wait_for_timeout(2000)
            p.screenshot(path=out/'battle.png')
            p.locator('.settlement').wait_for(timeout=110000)
            p.wait_for_timeout(900)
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
    parser.add_argument('--browser',choices=('chrome','msedge'),default='chrome')
    args=parser.parse_args()
    run(args.directory,args.browser)
