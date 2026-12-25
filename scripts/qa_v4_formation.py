#!/usr/bin/env python3
"""Exercise a V3 profile in a fresh Chrome context per viewport.

python -X utf8 scripts/qa_v4_formation.py --url http://127.0.0.1:5195 --out output/v4/formation/replay
"""
import argparse
import json
import re
from datetime import datetime
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

ready = "window.__MYTHBORNE__?.gl?.isReady() && !document.querySelector('#opening')?.open"
SIZES = ['390x844', '320x568', '844x390', '1366x768', '1920x1080', '667x375']
SCROLLS = """art_spirit_breath art_shift_formation art_aegis_bell art_golden_elixir
art_break_array art_battle_drum art_weak_curse art_divine_focus array_zhuxian array_bagua
array_liangyi array_wuxing array_jiuqu guard_jinguang guard_dinghai guard_qimen
guard_qingxin guard_tishen""".split()


def exercise(ctx, p, base, out, result):
    w, h = result['size']
    touch = result['touch']
    dev=ctx.new_cdp_session(p)
    p.on('pageerror',lambda e:result['errors'].append(str(e)))
    p.on('console',lambda m:result['errors'].append(m.text[:200]) if m.type=='error' else None)
    p.set_default_timeout(9000)
    def press(q):
        x=p.locator(q+':visible').first
        if touch:
            x.tap()
            pause(90)
        else:x.click()
    def pause(n=260):p.wait_for_timeout(n)
    def state():
        return p.evaluate("""()=>{
            const a=__MYTHBORNE__,s=a.save;
            return {party:s.formation,gear:s.equippedTreasures,deck:s.deckScrolls,screen:a.screen,
                presets:s.presets,version:s.version,ghost:!!document.querySelector('.moving-card')};
        }""")
    def shot(k):
        pause()
        result['frames'][k]=p.evaluate("""()=>{
            const c=document.querySelector('.squad-content');
            const labels=[...c.querySelectorAll('b,small,.hero-name,.scroll-confirm')];
            return {overflow:[c.scrollWidth-c.clientWidth,c.scrollHeight-c.clientHeight],
                clipped:labels.filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2)
                    .map(e=>[e.className,e.textContent.trim().slice(0,15),e.scrollWidth-e.clientWidth])};
        }""")
        if k in ('reserves','reserve-delta'):
            assert p.locator('.squad-content').evaluate('el=>Math.abs(el.scrollLeft)<=4'), 'formation shifted horizontally'
        assert not result['frames'][k]['clipped'], result['frames'][k]
        p.screenshot(path=out/f'{w}x{h}-{k}.jpg',quality=88)
    def check_receipt(controls):
        # A visible toast must not cover a card or an action button, even if
        # pointer-events:none would allow Playwright to click through it.
        assert p.evaluate('''selector=>{
          const box=document.querySelector('.toast-item')?.getBoundingClientRect();
          return !box || [...document.querySelectorAll(selector)].every(el=>{
            const r=el.getBoundingClientRect();
            return !r.width || box.right<=r.left || box.left>=r.right || box.bottom<=r.top || box.top>=r.bottom;
          });
        }''',controls), 'receipt covered '+controls
    def center(q):
        t=p.locator(q).bounding_box()
        return t['x']+t['width']/2,t['y']+t['height']/2
    def drag(src,dst,mid=False,cancel=False,hint=None):
        def point(q):
            return center(q if isinstance(q,str) else f'[data-form-slot="{q}"] .commander')
        x,y=point(src)
        u,v=point(dst) if dst is not None else (8,8)
        assert all(0 < n < limit for n,limit in [(x,w),(u,w),(y,h),(v,h)]), (x,y,u,v)
        if touch:
            for i in range(9):
                dev.send('Input.dispatchTouchEvent',dict(type='touchStart' if not i else 'touchMove',touchPoints=[dict(x=x+(u-x)*i/8,y=y+(v-y)*i/8,id=1)]))
                pause(15)
            if mid:shot('aim')
            if hint:assert hint in p.locator('.moving-card').get_attribute('data-hint')
            dev.send('Input.dispatchTouchEvent',dict(type='touchCancel' if cancel else 'touchEnd',touchPoints=[]))
        else:
            p.mouse.move(x,y)
            p.mouse.down()
            p.mouse.move(u,v,steps=9)
            if mid:shot('aim')
            if hint:assert hint in p.locator('.moving-card').get_attribute('data-hint')
            p.mouse.up()
        pause(290)
    p.goto(base,timeout=30000,wait_until='domcontentloaded')
    p.wait_for_function(ready,timeout=30000)
    # A V3 profile with reserves and all scrolls. The application must migrate
    # the local bytes itself. This works on packaged builds without Vite imports.
    p.evaluate("""ids=>{
        const s=structuredClone(__MYTHBORNE__.save);
        s.version=3;
        s.equippedTreasures=s.equippedTreasures.slice(0,3);
        s.presets[0].treasures=s.presets[0].treasures.slice(0,3);
        s.roster.sun_wukong={...s.roster.nezha,id:'sun_wukong'};
        s.treasures.xuanyuan_sword={id:'xuanyuan_sword',level:1,refine:1};
        s.unlockedScrolls=ids;
        localStorage.setItem('mythborne_save_v1_slot_0',JSON.stringify(s));
    }""", SCROLLS)
    p.reload(timeout=30000,wait_until='domcontentloaded')
    p.wait_for_function(ready,timeout=30000)
    press('[data-nav=campaign]')
    pause(420)
    start=state()
    assert start['version']==5 and start['gear'][-1] is None and len(start['gear'])==4,start
    assert p.evaluate("JSON.parse(localStorage.getItem('mythborne_save_v1_slot_0_before_v4')).version===3")
    result['checks'].append('v3 migration')
    shot('start')
    drag(0,1,True)
    after=state()
    assert after['screen']=='campaign' and not after['ghost'] and after['party'][0]=='zhu_bajie' and after['party'][1]=='nezha',after
    shot('swapped')
    press('[data-plan=undo]')
    pause()
    assert state()==start,state()
    drag(0,2)
    assert state()['party'][0] is None and state()['party'][2]=='nezha',state()
    press('[data-plan=undo]')
    pause()
    assert state()==start,state()
    drag(0,None)

    assert state()==start,state()
    if touch:
        drag(0,1,cancel=True)
        assert state()==start,state()
    result['checks'].append('drag swap/move undo, cancel')
    press('[data-plan=reserves]')
    pause()
    shot('reserves')
    drag('[data-reserve=sun_wukong] > i',0)
    assert state()['party'][0]=='sun_wukong' and state()['screen']=='campaign',state()
    press('[data-plan=undo]')
    assert state()==start,state()
    press('[data-reserve=sun_wukong]')
    shot('reserve-delta')
    press('[data-form-slot="2"]')
    assert state()['party'][2]=='sun_wukong' and state()['screen']=='campaign',state()
    press('[data-plan=undo]')
    assert state()==start,state()
    press('[data-plan=reserves]')
    result['checks'].append('reserve drag replacement + tap deployment + undo')
    press('[data-form-slot="2"]')
    press('[data-candidate=sun_wukong]')
    press('[data-book=commit]')
    pause(400)
    press('[data-pick=treasure][data-pick-slot="3"]')
    press('[data-candidate=xuanyuan_sword]')
    press('[data-book=commit]')
    pause(800)
    assert state()['gear'][3]=='xuanyuan_sword' and state()['party'][2]=='sun_wukong',state()
    shot('full')
    press('[data-camp-tab=synergy]')
    assert '三才归元' in p.locator('.bond-list').inner_text()
    shot('synergy')
    press('[data-camp-tab=deck]')
    shot('deck')
    assert '14/14' in p.locator('[data-camp-tab=deck]').inner_text()
    press('[data-edit-scroll]')
    pause()
    drag('.scroll-slots [data-edit-scroll="0"]','.scroll-slots [data-edit-scroll="3"]')
    swapped=list(start['deck'])
    swapped[0],swapped[3]=swapped[3],swapped[0]
    assert state()['deck']==swapped,state()
    shot('scroll-swap')
    press('[data-plan=undo]')
    assert state()['deck']==start['deck']
    result['checks'].append('drag swap first and fourth scroll + undo')
    for _ in range(2):
        press('[data-edit-scroll]')
        # Opening a partially filled deck focuses the first empty slot.
        press('.scroll-slots [data-edit-scroll="0"]')
        press('[data-plan=remove-scroll]')
    compact=state()['deck']
    assert len(compact)==2
    press('[data-edit-scroll]')
    pause()
    drag('.scroll-slots [data-edit-scroll="0"]','.scroll-slots [data-edit-scroll="3"]',hint='秘卷二')
    assert state()['deck']==compact[::-1]
    for _ in range(3):
        press('[data-plan=undo]')
    assert state()['deck']==start['deck']
    result['checks'].append('compact deck preview matches drop position')
    press('[data-edit-scroll]')
    press('[data-edit-scroll="1"]')
    press('[data-school=art]')
    shot('choice')
    press('[data-learn=art_battle_drum]')
    shot('preview')
    check_receipt('[data-plan=commit-scroll], [data-plan=remove-scroll]')
    visible=p.locator('[data-learn=art_battle_drum]').evaluate('''el=>{const a=el.getBoundingClientRect(),b=el.parentElement.getBoundingClientRect();return a.bottom<=b.bottom+1&&a.top>=b.top-1}''')
    assert visible, 'chosen scroll clipped'
    assert state()['deck']==start['deck']
    press('[data-plan=commit-scroll]')
    assert state()['deck'][1]=='art_battle_drum'
    press('[data-plan=undo]')
    assert state()['deck']==start['deck']
    press('[data-edit-scroll]')
    press('[data-school=array]')
    press('[data-learn=array_jiuqu]')
    press('[data-plan=close-scroll]')
    assert state()['deck']==start['deck']
    press('[data-edit-scroll]')
    press('[data-school=guardian]')
    press('[data-learn=guard_tishen]')
    press('[data-plan=remove-scroll]')
    assert len(state()['deck'])==3
    press('[data-plan=undo]')
    assert state()['deck']==start['deck']
    result['checks'].append('three filters + cancel + remove and undo')
    result['checks'].append('6 heroes, 4 treasures, 14 cards, quick swap and undo')
    press('[data-camp-tab=presets]')
    p.locator('#preset-name').fill('满阵')
    press('[data-plan=store]')
    shot('saved')
    press('[data-load-preset=preset_1]')
    press('[data-plan=preset]')
    assert state()['gear'][3] is None and state()['party'][2] is None
    press('[data-plan=undo]')
    assert state()['gear'][3]=='xuanyuan_sword' and state()['party'][2]=='sun_wukong'
    p.reload(timeout=30000,wait_until='domcontentloaded')
    p.wait_for_function(ready,timeout=30000)
    press('[data-nav=campaign]')
    assert state()['gear'][3]=='xuanyuan_sword' and state()['party'][2]=='sun_wukong'
    result['checks'].append('preset load + undo + reload')
    if p.locator('[data-plan=mode]').get_attribute('aria-pressed')=='true':press('[data-plan=mode]')
    press('#btn-launch-battle')
    p.wait_for_function('!!__MYTHBORNE__.battleState')
    result['battle']=p.evaluate("""()=>{const s=__MYTHBORNE__.battleState;return [s.units.filter(x=>x.team==='player').length,s.equippedTreasureIds.length,s.hand.length,s.drawPile.length,s.resonance.pattern]}""")
    assert result['battle']==[6,4,5,9,'2-1-1'],result['battle']
    p.wait_for_function("document.querySelectorAll('.hand-card').length===5 && !__MYTHBORNE__.choreo.isBusy()")
    def select_card():
        pause(460)
        x,y=p.locator('.hand-card .hc-cost').last.evaluate(
            'el=>{const r=el.getBoundingClientRect(); return [r.x+r.width/2,r.y+r.height/2]}')
        if touch:p.touchscreen.tap(x,y)
        else:p.mouse.click(x,y)
        p.locator('.card-preview-callout.armed').wait_for()
    select_card()
    press('[data-card-order=tuck]')
    p.wait_for_function('__MYTHBORNE__.battleState.tuckUsedThisRound')
    pause(260)
    p.locator('.toast-item').wait_for()
    check_receipt('.hand-card')
    select_card()
    assert not p.locator('.toast-item').count()
    assert p.locator('.prepare-card button:disabled').filter(has_text='已换牌').count()==1
    assert not p.locator('[data-card-order=tuck]').count()
    pause()
    p.screenshot(path=out/f'{w}x{h}-hand.jpg',quality=90)
    result['checks'].append('one manual exchange per round + disabled state')
    assert not result['errors'],result['errors']
    print(w,result['checks'],result['battle'],flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url', default='http://127.0.0.1:5195')
    parser.add_argument('--out', type=Path, default=Path('output/v4/formation') / datetime.now().strftime('%Y%m%d-%H%M%S'))
    parser.add_argument('--sizes', nargs='+', default=SIZES)
    args = parser.parse_args()
    url = urlsplit(args.url)
    if url.scheme not in ('http', 'https') or not url.hostname:
        parser.error('Supply an HTTP or HTTPS URL')
    if not all(re.fullmatch(r'[1-9][0-9]{2,3}x[1-9][0-9]{2,3}', s) for s in args.sizes):
        parser.error('Use viewport sizes such as 390x844')
    origin = f'{url.scheme}://{url.netloc}/'
    args.out.mkdir(parents=True, exist_ok=False)
    log = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome', headless=True, args=['--enable-webgl','--ignore-gpu-blocklist'])
        try:
            for size in args.sizes:
                w, h = map(int, size.split('x'))
                touch = w < 960
                ctx = browser.new_context(viewport=dict(width=w,height=h), device_scale_factor=1,
                                          has_touch=touch, is_mobile=touch, locale='zh-CN',
                                          service_workers='block', accept_downloads=False)
                ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(origin) else r.abort())
                page = ctx.new_page()
                result = dict(size=[w,h], touch=touch, browser=browser.version, errors=[], frames={}, checks=[])
                log.append(result)
                try:
                    exercise(ctx, page, args.url, args.out, result)
                except Exception as exc:
                    result['failure'] = str(exc)[:500] or type(exc).__name__
                    page.screenshot(path=args.out/f'{size}-failure.jpg')
                    raise
                finally:
                    (args.out/'result.json').write_text(json.dumps(log, ensure_ascii=False, indent=2), encoding='utf-8')
                    ctx.close()
        finally:
            browser.close()


if __name__ == '__main__':
    main()
