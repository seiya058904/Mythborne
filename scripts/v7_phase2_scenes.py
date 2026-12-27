"""Real menu, loadout and arena paths, isolated Chrome context per viewport."""
import json, sys
from pathlib import Path
from v3_film import local_web, sync_playwright

def walk(browser,origin,folder,w,h,live):
    mobile=h<500 or w<500
    c=browser.new_context(viewport=dict(width=w,height=h),device_scale_factor=1,
        has_touch=mobile,is_mobile=mobile,locale='zh-CN')
    p=c.new_page()
    p.set_default_timeout(12000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    p.add_init_script("""localStorage.setItem('mythborne_settings_v1',
        JSON.stringify({quality:'high',battleSpeed:1,autoPlayCards:false}))""")
    p.goto(origin,wait_until='domcontentloaded')
    p.wait_for_function('window.__MYTHBORNE__?.gl.isReady()&&!document.querySelector("#opening").open')
    def click(sel):
        e=p.locator(sel+':visible').first
        (e.tap if mobile else e.click)()
    def snap(key,t=400):
        if t:p.wait_for_timeout(t)
        p.screenshot(path=folder/f'{w}-{key}.jpg',quality=94)
    try:
        if live:
            click('[data-open-modal=power]')
            click('.field-notes>summary')
            click('.field-notes details>summary')
            p.locator('.field-notes details[open]').evaluate("n=>n.scrollIntoView({block:'center'})")
            snap('secret')
            notes=p.locator('.field-notes details').all_text_contents()
            assert len(notes)==4
            (folder/f'{w}-notes.json').write_text(json.dumps(notes,ensure_ascii=False),encoding='utf8')
            assert p.locator('.field-notes').evaluate("n=>n.scrollWidth<=n.clientWidth+2")
            click('[data-close-modal]')
            click('[data-nav=campaign]')
            if not p.locator('#btn-auto-form').is_visible():click('[data-pane-to=squad]')
            click('#btn-auto-form')
            click('[data-rec-mode=meta_top]')
            assert p.locator('[data-rec-idx]').count()==10
            click('[data-rec-idx="9"]')
            click('[data-rec-idx="0"]')
            click('[data-rec-view=ideal]')
            p.locator('.rec-modes').evaluate("n=>n.scrollIntoView({block:'start'})")
            snap('lineup')
            click('[data-rec-view=playable]')
            p.wait_for_timeout(340)  # same-position double tap guard on the preview
            click('[data-plan=adopt]')
            p.wait_for_function('!document.querySelector(".rec-modes")')
            p.wait_for_timeout(360)
        click('[data-open-modal=settings]')
        click('[data-manage]')
        assert '空白存档' in p.locator('.profile').nth(1).inner_text()
        with p.expect_file_chooser() as picker:click('[data-import="1"]')
        picker.value.set_files('docs/Mythborne-V5-Endgame.json')
        click('[data-accept]')
        p.wait_for_function('__MYTHBORNE__.save.slotIndex===1')
        click('[data-nav=campaign]')
        p.wait_for_selector('#btn-launch-battle')
        p.evaluate("""()=>{const a=window.a=__MYTHBORNE__,start=a.startBattle.bind(a);
          a.startBattle=s=>start(s,3201)}""")
        click('#btn-launch-battle')
        p.wait_for_function("a.screen==='battle'&&!a.arrival.active&&!a.choreo.isBusy()")
        assert not p.evaluate('a.battleAutoPlay')
        snap('hand')
        p.evaluate("""()=>{for(const u of a.battleState.units)if(u.team==='player'){
          u.rage=100;u.plannedAction='ultimate';
        }}""")
        click('#btn-execute-arena')
        p.wait_for_function("a.choreo.action?.cast.skillKind==='ultimate' && a.choreo.action?.time-a.choreo.action?.contactAt>1.6")
        snap('volley',0)
        stats=p.evaluate("""()=>[...document.querySelectorAll('#fx-text-layer .float-text b')].flatMap(n=>{
          const r=n.getBoundingClientRect();return r.width&&r.height?[[n.textContent,r.x,r.y,r.width,r.height]]:[]})""")
        (folder/f'{w}-numbers.json').write_text(json.dumps(stats,ensure_ascii=False),encoding='utf8')
        assert not errors,errors
        print(folder,w,len(stats),errors,flush=True)
    except Exception:
        snap('failure',0)
        print(p.locator('body').inner_text()[:310],errors,flush=True)
        raise
    finally:c.close()

if __name__=='__main__':
    web,tag=sys.argv[1:3]
    folder=Path('output/playwright/phase2')/tag
    folder.mkdir(exist_ok=True,parents=True)
    with local_web(Path(web).resolve()) as origin,sync_playwright() as pw:
        b=pw.chromium.launch(channel='chrome',args=['--enable-webgl','--ignore-gpu-blocklist'])
        for w,h in [(390,844),(844,390),(1440,810)]:
            if len(sys.argv)<4 or str(w) in sys.argv[3:]:walk(b,origin,folder,w,h,tag!='old')
        b.close()
