#!/usr/bin/env python3
"""Replay menus and imports against an isolated, disposable Vite origin."""
import argparse
import json

from v3_choreography import ROOT,source_browser
from v3_film_hands import READY

OUT=ROOT/'output/v3/films'
SIZES=[(1280,720),(1920,1080),(1024,576),(844,390),(667,375),(393,852),(320,568),(280,653)]


def open_menu(page,tab):
    page.locator(f'[data-open-modal={tab}]:visible').first.click()
    page.wait_for_selector(f'dialog[open] .sheet-{tab}')
    page.wait_for_timeout(240)


def fixture(page,url,errors):
    page.on('console',lambda m:errors.append(m.text[:240]) if m.type=='error' else None)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_default_timeout(30000)
    page.goto(url,wait_until='domcontentloaded')
    page.wait_for_function(READY)
    return page.evaluate("""async()=>{
      window.game=window.__MYTHBORNE__;
      const {createFreshSave,saveSlot}=await import('/src/engine/saveManager.ts');
      const {advanceGrowth}=await import('/src/engine/progression.ts');
      const {CAMPAIGN_STAGES}=await import('/src/data/campaign.ts');
      const s=createFreshSave(1);
      s.gold=800000;
      for (const id of s.formation) if (id) advanceGrowth(s,'deity',id,18);
      s.formation.reverse();
      s.playerName='试剑昆仑';
      s.jade=18600;
      s.clearedStages=CAMPAIGN_STAGES.slice(0,13).map(s=>s.id);
      if (!saveSlot(s)) throw new Error('Fixture save failed');
      return JSON.stringify(s);
    }""")


def capture(page,out,tab):
    open_menu(page,tab)
    records=[]
    for w,h in SIZES:
        page.set_viewport_size({'width':w,'height':h})
        page.mouse.move(0,0)
        page.wait_for_timeout(230)
        page.screenshot(path=out/f'{tab}-{w}.png')
        row=page.evaluate("""()=>{
          const panel=document.querySelector('dialog[open] :is(.paper-card,.preference-scroll)');
          const body=panel.querySelector('.paper-content');
          const b=panel.getBoundingClientRect();
          const crop=[...panel.querySelectorAll('button,label,output,article,header,footer')].filter(el=>el.clientWidth>0&&el.scrollWidth-el.clientWidth>3);
          return {width:innerWidth,height:innerHeight,bounds:[b.x,b.y,b.right,b.bottom],
            excess:body.scrollWidth-body.clientWidth,scrollY:body.scrollHeight-body.clientHeight,
            crop:crop.map(el=>el.textContent.trim().slice(0,20))};
        }""")
        records.append(row)
        if row['scrollY']>8:
            page.locator('dialog[open] .paper-content').evaluate('el=>el.scrollTop=el.scrollHeight')
            page.wait_for_timeout(90)
            page.screenshot(path=out/f'{tab}-{w}-bottom.png')
            page.locator('dialog[open] .paper-content').evaluate('el=>el.scrollTop=0')
        print(tab,w,row['excess'],row['scrollY'],row['crop'],flush=True)
    page.keyboard.press('Escape')
    page.wait_for_function("game.modal==='none'")
    page.set_viewport_size({'width':1280,'height':720})
    return records


def open_at(page,url):
    page.goto(url,wait_until='domcontentloaded')
    page.wait_for_function(READY)
    page.evaluate('window.game=window.__MYTHBORNE__;void 0')


def settings(page,out,url):
    open_menu(page,'settings')
    def pane(key):
        tab=page.locator(f'[data-pref-pane={key}]')
        if tab.is_visible():
            tab.click()
            assert tab.get_attribute('aria-pressed')=='true'
    for speed in [3,1,2]:
        page.locator(f'[data-pref-speed="{speed}"]').click()
        assert page.evaluate('game.settings.battleSpeed===game.sound.settings.battleSpeed')
    for tier in ['low','medium','auto','high']:
        pane('picture')
        page.locator(f'[data-set-qual={tier}]').click()
        if tier!='auto':
            assert page.evaluate('game.gl.qualityTier')==tier
        else:
            expected={'high':'高','medium':'中','low':'低'}[page.evaluate('game.gl.qualityTier')]
            assert expected+'画质' in page.locator('[data-quality-note]').inner_text()
            pane('sound')
            page.locator('#set-master').focus()
            page.evaluate('()=>{for(let i=0;i<200;i++)game.gl.recordFrameMs(75)}')
            page.wait_for_function("document.querySelector('[data-quality-note]').textContent.includes('低画质')")
            assert page.evaluate("document.activeElement.id==='set-master'")
    pane('sound')
    page.locator('#set-muted').check()
    assert page.locator('[data-listen]').is_disabled()
    page.locator('#set-muted').uncheck()
    page.locator('[data-listen]').click()
    pane('war')
    page.locator('#set-auto').uncheck()
    page.locator('#set-skip-ult').check()
    page.locator('#set-fast').check()
    pane('picture')
    page.locator('#set-reduced').check()
    assert page.locator('.pref-toggle').count()==6
    assert page.evaluate("""()=>[...document.querySelectorAll('.pref-toggle')].every(
        node=>getComputedStyle(node,'::after').content.includes(node.checked?'开':'关'))""")
    assert page.evaluate('game.gl.settings.reducedMotion && game.sound.settings.reducedMotion && game.fx.reducedMotion && !game.battleAutoPlay')
    pane('sound')
    slider=page.locator('#set-sfx')
    box=slider.bounding_box()
    x,y=box['x']+6,box['y']+box['height']/2
    page.mouse.move(x,y)
    page.mouse.down()
    page.mouse.move(x+box['width']*.55,y,steps=30)
    page.mouse.up()
    slider.focus()
    for _ in range(5):
        page.keyboard.press('ArrowRight')
    vol=page.evaluate('game.settings.sfxVol')
    assert .56<vol<.71 and page.evaluate('game.settings.sfxVol===game.sound.settings.sfxVol')
    page.keyboard.press('F3')
    assert page.evaluate("game.showPerfHud && document.activeElement.id==='set-sfx' && document.querySelector('#btn-toggle-perf').checked")
    page.keyboard.press('F3')
    assert not page.locator('#btn-toggle-perf').is_checked()
    page.screenshot(path=out/'settings-adjusted.png')
    page.keyboard.press('Escape')
    persisted=page.evaluate('game.settings')
    open_at(page,url)
    assert page.evaluate('game.settings')==persisted
    return persisted


def load_input(page,slot,backup):
    with page.expect_file_chooser() as chooser:
        page.locator(f'[data-import="{slot}"]').click()
    chooser.value.set_files({'name':'fixture.json','mimeType':'application/json','buffer':backup.encode('utf-8')})


def inspect_slots(page,out,url,backup):
    def read(slot):
        return page.evaluate("i=>localStorage.getItem('mythborne_save_v1_slot_'+i)",slot)
    page.set_viewport_size({'width':393,'height':852})
    open_menu(page,'slots')
    original=read(0)
    with page.expect_download() as export:
        page.locator('[data-export="1"]').click()
    assert export.value.path().read_text('utf-8')==backup
    load_input(page,0,backup)
    page.wait_for_selector('[data-abandon]')
    assert page.locator('.compare-saves article').count()==2 and page.evaluate("document.activeElement.hasAttribute('data-abandon')")
    page.screenshot(path=out/'slots-replace-393.png')
    page.keyboard.press('Escape')
    assert read(0)==original and page.evaluate("document.activeElement.dataset.import==='0' && game.modal==='slots'")
    page.set_viewport_size({'width':1280,'height':720})
    load_input(page,0,backup)
    page.wait_for_selector('[data-abandon]')
    page.screenshot(path=out/'slots-replace-1280.png')
    page.locator('[data-abandon]').click()
    assert read(0)==original
    load_input(page,0,'bad JSON')
    page.wait_for_function("document.querySelector('dialog[open] [role=status]').textContent.includes('格式')")
    assert read(0)==original
    load_input(page,2,backup)
    page.wait_for_selector('[data-accept]')
    page.locator('[data-accept]').click()
    page.wait_for_function("game.modal==='none' && game.save.slotIndex===2")
    assert json.loads(read(2))['playerName']=='试剑昆仑'
    open_at(page,url)
    assert page.evaluate('game.save.slotIndex')==2
    open_menu(page,'slots')
    page.locator('[data-switch-slot="0"]').click()
    page.wait_for_function("game.save.slotIndex===0 && game.modal==='none'")
    page.set_viewport_size({'width':320,'height':568})
    open_menu(page,'slots')
    reset=page.locator('[data-reset-slot="2"]')
    reset.scroll_into_view_if_needed()
    old=page.locator('.paper-content').evaluate('el=>el.scrollTop')
    reset.click()
    page.wait_for_selector('[data-abandon]')
    page.locator('[data-abandon]').click()
    actual=page.locator('.paper-content').evaluate('el=>el.scrollTop')
    assert abs(old-actual)<2 and read(2)
    assert page.evaluate("document.activeElement.dataset.resetSlot==='2'")
    # A protected newer slot must survive a stale overwrite confirmation.
    load_input(page,2,original)
    page.wait_for_selector('[data-accept]')
    future=json.dumps({**json.loads(backup),'version':99},ensure_ascii=False)
    page.evaluate("data=>localStorage.setItem('mythborne_save_v1_slot_2',data)",future)
    page.locator('[data-accept]').click()
    page.wait_for_function("document.querySelector('dialog[open] [role=status]').textContent.includes('未完成')")
    assert read(2)==future and page.locator('[data-import="2"],[data-reset-slot="2"],[data-switch-slot="2"]').count()==0
    page.locator('[data-export="2"]').scroll_into_view_if_needed()
    page.screenshot(path=out/'slots-protected-320.png')
    assert read(0)==original
    return {'importedAndReloaded':True,'exportExact':True,'rejectedInvalid':True,'preservedNewer':True,
            'resetScroll':[old,actual],'activeSlot':page.evaluate('game.save.slotIndex')}


def legacy(page,out,url,backup):
    old=json.dumps({**json.loads(backup),'version':2,'elixir':39,'spiritStone':27,
            'playerName':'<仙主>长名称与旧档资源验证'+'云'*33,'jade':9007199254740982},ensure_ascii=False)
    page.evaluate("raw=>localStorage.setItem('mythborne_save_v1_slot_1',raw)",old)
    open_at(page,url)
    open_menu(page,'slots')
    page.locator('[data-switch-slot="1"]').click()
    page.wait_for_function("game.save.slotIndex===1 && game.modal==='none'")
    initial=page.evaluate('game.save.gold')
    assert initial>json.loads(old)['gold']
    open_menu(page,'slots')
    with page.expect_download() as export:
        page.locator('[data-original="1"][data-before="3"]').click()
    assert export.value.path().read_text('utf-8')==old
    for w,h in [(320,568),(667,375),(1024,576)]:
        page.set_viewport_size({'width':w,'height':h})
        page.wait_for_timeout(170)
        page.locator('[data-original="1"][data-before="3"]').scroll_into_view_if_needed()
        page.screenshot(path=out/f'legacy-{w}.png')
        assert page.evaluate("""()=>[...document.querySelectorAll('dialog[open] .profile,dialog[open] .paper-content')]
          .every(el=>el.scrollWidth<=el.clientWidth+1)""")
    open_at(page,url)
    assert page.evaluate('game.save.gold')==initial and page.evaluate('game.save.version')==5
    open_menu(page,'slots')
    page.locator('[data-switch-slot="0"]').click()
    page.wait_for_function("game.save.slotIndex===0 && game.modal==='none'")
    return {'legacyExact':True,'goldOnReload':initial}


def battle_panels(page,out):
    page.set_viewport_size({'width':1280,'height':720})
    page.locator('[data-nav=campaign]').first.click()
    open_menu(page,'power')
    page.screenshot(path=out/'power.png')
    page.keyboard.press('Escape')
    page.locator('#btn-launch-battle').click()
    page.wait_for_function("game.battleState?.phase==='player_planning'")
    page.wait_for_timeout(440)
    result=[]
    for tab,selector in [('piles','#btn-open-draw-pile'),('orders','#btn-war-room'),('settings','.skirmish [data-open-modal=settings]'),('retreat','#btn-retreat')]:
        page.locator(selector).click()
        page.wait_for_selector(f'dialog[open] .sheet-{tab}')
        before=page.evaluate('game.battleTime')
        for w,h in [(844,390),(320,568)]:
            page.set_viewport_size({'width':w,'height':h})
            page.wait_for_timeout(240)
            q=page.evaluate("""()=>{
             const header=document.querySelector('dialog[open] :is(.paper-card,.preference-scroll)>header'),button=header.querySelector('button');
             const box=button.getBoundingClientRect();
             const title=header.querySelector('h2');
             return [title.scrollWidth-title.clientWidth,
               document.elementFromPoint(box.x+box.width/2,box.y+box.height/2).closest('button')===button,
               game.battleTime]
            }""")
            page.screenshot(path=out/f'battle-{tab}-{w}.png')
            assert q[0]<3 and q[1] and q[2]==before,(tab,w,q,before)
            result.append([tab,w,q])
        page.locator('dialog[open] header [data-close-modal]').click()
        page.wait_for_function("game.modal==='none'")
        assert page.evaluate("game.battleState.phase==='player_planning'")
    return result


def mature_slots(page,url,errors,out,cast):
    fixture(page,url,errors)
    saved=json.loads((OUT/cast/'cast.json').read_text('utf-8'))['save']
    open_menu(page,'slots')
    starting=page.evaluate("localStorage.getItem('mythborne_save_v1_slot_0')")
    load_input(page,2,json.dumps(saved,ensure_ascii=False))
    page.locator('[data-accept]').click()
    page.wait_for_function("game.modal==='none' && game.save.slotIndex===2")
    open_menu(page,'slots')
    progress=page.locator('.profile.current .profile-stat').inner_text()
    ascended=page.locator('.profile.current .consecrated').count()
    assert '战役 15/15' in progress and f"无尽 {saved['endlessFloor']-1} 重" in progress
    assert ascended==sum(bool(saved['roster'][x].get('awakened')) for x in saved['formation'] if x)
    for w,h in [(1280,720),(844,390),(393,852),(320,568),(280,653)]:
        page.set_viewport_size({'width':w,'height':h})
        page.locator('.profile.current').scroll_into_view_if_needed()
        page.wait_for_timeout(190)
        page.screenshot(path=out/f'mature-{w}.png')
        assert page.evaluate("""()=>[...document.querySelectorAll('dialog[open] .profile,dialog[open] .paper-content')]
            .every(el=>el.scrollWidth<=el.clientWidth+1)""")
    page.set_viewport_size({'width':1280,'height':720})
    before=page.evaluate("localStorage.getItem('mythborne_save_v1_slot_2')")
    load_input(page,2,starting)
    warning=page.locator('#slot-warning').inner_text()
    assert '证道形态' in warning and '无尽' in warning and '15 关进度' in warning
    page.screenshot(path=out/'mature-warning.png')
    page.keyboard.press('Escape')
    assert before==page.evaluate("localStorage.getItem('mythborne_save_v1_slot_2')")
    page.set_viewport_size({'width':280,'height':653})
    stress={**saved,'playerName':'<Long_Title_xxxx'*3,'gold':9_007_199_254_740_990,'jade':10_999_999_999}
    load_input(page,0,json.dumps(stress,ensure_ascii=False))
    page.wait_for_selector('[data-abandon]')
    page.locator('.profile.current h3').scroll_into_view_if_needed()
    page.screenshot(path=out/'mature-long-name.png')
    assert page.locator('.profile.current h3').inner_text()==stress['playerName']
    assert page.evaluate("""()=>[...document.querySelectorAll('dialog[open] .profile,dialog[open] .paper-content')]
        .every(el=>el.scrollWidth<=el.clientWidth+1)""")
    page.keyboard.press('Escape')
    assert starting==page.evaluate("localStorage.getItem('mythborne_save_v1_slot_0')")
    return dict(progress=progress,ascended=ascended,warning=warning)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--name',required=True)
    parser.add_argument('--interactive',action='store_true')
    parser.add_argument('--cast',help='Optional mature save directory from v3_film_cast.js')
    args=parser.parse_args()
    if not args.name.replace('-','').isalnum() or (args.cast and not args.cast.replace('-','').isalnum()):
        raise ValueError('Invalid evidence folder')
    out=OUT/args.name
    out.mkdir(parents=True,exist_ok=False)
    errors=[]
    result={'errors':errors}
    with source_browser() as (browser,url):
        page=browser.new_page(viewport={'width':1280,'height':720},has_touch=True)
        backup=fixture(page,url,errors)
        for tab in ['settings','slots']:
            result[tab]=capture(page,out,tab)
        if args.interactive:
            result['settingsReloaded']=settings(page,out,url)
            print('settings ok',flush=True)
            result['backup']=inspect_slots(page,out,url,backup)
            print('slots ok',flush=True)
            result['legacy']=legacy(page,out,url,backup)
            print('legacy ok',flush=True)
            result['war']=battle_panels(page,out)
            print('battle ok',flush=True)
            assert all(not r['crop'] and not r['excess'] for key in ['settings','slots'] for r in result[key])
        page.close()
        if args.cast:
            page=browser.new_page(viewport={'width':1280,'height':720},has_touch=True)
            result['mature']=mature_slots(page,url,errors,out,args.cast)
            page.close()
    (out/'panels.json').write_text(json.dumps(result,ensure_ascii=False,indent=1),'utf-8')
    if errors:
        raise RuntimeError(errors)
