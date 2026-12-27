"""Isolated production smoke test. Actions use the visible controls only."""
from pathlib import Path
import sys,json
from v3_film import local_web, sync_playwright
web, dest=map(Path,sys.argv[1:3])
dest.mkdir(parents=True,exist_ok=True)
errors=[]
with local_web(web.resolve()) as url,sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',args=['--enable-webgl','--ignore-gpu-blocklist'])
    p=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,locale='zh-CN')
    p.set_default_timeout(12000)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    def tap(q):
        p.locator(q+':visible').first.tap()
        p.wait_for_timeout(280)
    def read(expr):
        return p.evaluate('()=>{const a=window.__MYTHBORNE__;return '+expr+'}')
    def shot(name):
        p.screenshot(path=dest/(name+'.jpg'),quality=90)
    def summon(kind,tier):
        tap('[data-pack-mode='+kind+']')
        tap('[data-select-'+kind+'-pack='+tier+']')
        tap('#btn-rip-pack')
        tap('#btn-reveal-skip')
        p.wait_for_selector('#btn-pack-again')
        shot(kind)
        tap('#btn-pack-again')
    try:
        p.goto(url,wait_until='domcontentloaded')
        p.wait_for_function('window.__MYTHBORNE__?.gl.isReady()',timeout=45000)
        assert read('a.save.totalBattles===0&&a.save.formation.filter(Boolean).length===5')
        tap('[data-nav=campaign]')
        shot('start')
        for i in range(16):
            if i==1:
                tap('[data-open-modal=settings]')
                tap('[data-pref-speed="3"]')
                tap('[data-close-modal]')
                tap('[data-nav=packs]')
                summon('deity','primordial')
                summon('treasure','chaos_vault')
                tap('[data-nav=campaign]')
                tap('#btn-auto-form')
                tap('[data-rec-scope=full]')
                tap('[data-plan=adopt]')
            if i:
                summary=p.locator('.training-plan summary')
                if summary.count():
                    tap('.training-plan summary')
                    btn=p.locator('[data-plan=train]')
                    btn.scroll_into_view_if_needed()
                    cost=json.loads(btn.get_attribute('data-quote'))['cost']
                    if i==1:shot('quote')
                    gold=read('a.save.gold')
                    tap('[data-plan=train]')
                    assert read('a.save.gold')==gold-cost
                    if i==1:shot('trained')
            tap('#btn-launch-battle')
            if not i:
                p.wait_for_selector('#battle-round-pill')
                p.wait_for_timeout(1900)
                shot('firstBattle')
            p.wait_for_selector('.settlement',timeout=100000)
            record=read('({id:a.battleStage.id,w:a.battleResult.winner,r:a.battleResult.rounds,g:a.save.gold,team:a.save.formation,gl:a.gl.gl.getError()})')
            print(record,flush=True)
            if i in [0,14,15]:shot('result'+str(i))
            if record['w']!='player':break
            tap('[data-result-next]')
        p.reload(wait_until='domcontentloaded')
        p.wait_for_function('window.__MYTHBORNE__?.gl.isReady()',timeout=45000)
        print('persisted',read('a.save.clearedStages'),errors)
        assert not errors
    except Exception:
        shot('failure')
        print(p.locator('body').inner_text()[:550],errors)
        raise
    finally:
        b.close()
