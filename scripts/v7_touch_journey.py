"""Touch-only menu regression run. Uses a fresh nonpersistent Chrome context per size.
Only observes app data and trusted clicks. No save import, storage edits, or app calls.
"""
import argparse
import json
import time
import traceback
from pathlib import Path
from playwright.sync_api import sync_playwright

TRACE = """() => {
  window.touchJourney = [];
  window.addEventListener('click', e=>{
    const el=e.target.closest('button,input');
    if(!el || !e.isTrusted) return;
    const a=window.__MYTHBORNE__;
    const row={ms:Math.round(e.timeStamp), x:e.clientX, y:e.clientY, control:el.id||el.innerText,
      attrs:{...el.dataset}, gold:a?.save.gold, jade:a?.save.jade, payment:!!el.closest('.payment')};
    window.touchJourney.push(row);
    setTimeout(()=>row.prevented=e.defaultPrevented, 0);
  },true);
}"""
CLIP = """() => [...document.querySelectorAll(
  'button, label, input, select, h2, h3, .preference-scroll footer [role=status], .prize-note, .pity, .power-compare, .tier-price'
)].filter(e=>{
  const r=e.getBoundingClientRect(), c=getComputedStyle(e);
  if(!r.width || !r.height || r.bottom<0 || r.top>innerHeight || e.closest('[inert]') ||
    c.visibility==='hidden'||e.matches('[type=range]'))return false;
  return (r.left < -3 || r.right > innerWidth+3 ||
    (['hidden','clip'].includes(c.overflowX) && e.scrollWidth>e.clientWidth+5) ||
    (['hidden','clip'].includes(c.overflowY) && e.scrollHeight>e.clientHeight+5));
}).map(e=>[e.id||e.className,e.innerText.slice(0,36),e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight])"""
READY = "window.__MYTHBORNE__?.gl.isReady() && !document.querySelector('#opening')?.open"


def walk(browser, origin, out, w, h, rounds):
    out.mkdir(parents=True, exist_ok=False)
    ctx = browser.new_context(viewport=dict(width=w, height=h), is_mobile=True, has_touch=True,
                              device_scale_factor=1, locale='zh-CN')
    page = ctx.new_page()
    page.set_default_timeout(8000)
    page.set_default_navigation_timeout(30000)
    page.add_init_script(f'({TRACE})();')
    report = dict(taps=0, rotations=0, nav=0, speed=0, quality=0, toggles=0, sliders=0, reloads=0,
                  doubles=[], packs=[], growth=[], trace=[], clips={}, checks=[], errors=[], flags=[])
    page.on('pageerror', lambda err: report['errors'].append(str(err)))
    page.on('response', lambda r: report['errors'].append([r.status, r.url]) if r.status >= 400 else None)
    page.on('crash', lambda _: report['errors'].append('tab crashed'))
    start = time.monotonic()

    def app(field):
        return page.evaluate('(field)=>window.__MYTHBORNE__[field]', field)

    def state():
        save = app('save')
        save.pop('updatedAt', None)
        return dict(save=save, settings=app('settings'))

    def check(condition, label, details=None):
        if condition:
            report['checks'].append(label)
        else:
            report['flags'].append([label, details])
            print(out.name, 'CHECK', label, details, flush=True)

    def loc(selector):
        return page.locator(selector + ':visible').first

    def shot(name, wait=290):
        page.wait_for_timeout(wait)
        page.screenshot(path=out / (name + '.png'), timeout=25000)
        report['clips'][name] = page.evaluate(CLIP)
        print(out.name, name, flush=True)

    def tap(selector, fraction=None):
        control = loc(selector)
        if fraction is None:
            control.tap()
        else:
            control.scroll_into_view_if_needed()
            box = control.bounding_box()
            control.tap(position=dict(x=box['width']*fraction, y=box['height']/2))
            report['sliders'] += 1
        report['taps'] += 1

    def double(selector, gap=0):
        control = loc(selector)
        control.scroll_into_view_if_needed()
        box = control.bounding_box()
        pos = (box['x'] + box['width']/2, box['y'] + box['height']/2)
        i = page.evaluate('touchJourney.length')
        page.touchscreen.tap(*pos)
        if gap:
            page.wait_for_timeout(gap)
        page.touchscreen.tap(*pos)
        report['taps'] += 2
        page.wait_for_timeout(100)
        clicks = page.evaluate('i=>touchJourney.slice(i)', i)
        report['doubles'].append(dict(selector=selector, clicks=clicks))
        return clicks

    def rotate():
        size = page.viewport_size
        page.set_viewport_size(dict(width=size['height'], height=size['width']))
        page.wait_for_timeout(290)
        report['rotations'] += 1

    def nav(screen):
        tap(f'[data-nav={screen}]')
        page.wait_for_function('s=>window.__MYTHBORNE__.screen===s', arg=screen)
        report['nav'] += 1

    def pane(key):
        selector = f'[data-pref-pane={key}]'
        if loc(selector).is_visible():
            tap(selector)
            check(loc(selector).get_attribute('aria-pressed') == 'true', 'pane '+key)

    def switch(key):
        selector = f'[data-setting={key}]' if key != 'showPerfHud' else '#btn-toggle-perf'
        before = loc(selector).is_checked()
        tap(selector)
        value = app('showPerfHud') if key == 'showPerfHud' else app('settings')[key]
        check(value == loc(selector).is_checked() and before != value, 'toggle '+key, value)
        report['toggles'] += 1

    def settings():
        tap('[data-open-modal=settings]')
        for speed in (3, 1, 2):
            tap(f'[data-pref-speed="{speed}"]')
            check(app('settings')['battleSpeed'] == speed, f'speed {speed}')
            report['speed'] += 1
        for key in ('autoPlayCards', 'skipUltCutscene', 'fastReveal'):
            switch(key)
            switch(key)
        switch('skipUltCutscene')
        shot('02-war')
        pane('sound')
        for key, position in [('masterVol', .39), ('bgmVol', .63), ('sfxVol', .78)]:
            selector = f'[data-volume={key}]'
            tap(selector, .16)
            tap(selector, position)
            volume = app('settings')[key]
            check(abs(volume-position) < .1 and abs(volume-float(loc(selector).input_value())) < .01, key, volume)
        tap('[data-listen]')
        volumes = app('settings')
        switch('muted')
        check(loc('[data-listen]').is_disabled(), 'muted preview disabled')
        shot('03-muted')
        rotate()
        shot('04-rotated-settings')
        rotate()
        pane('sound')
        switch('muted')
        check(app('settings') == volumes and loc('[data-listen]').is_enabled(), 'volume survives mute and rotation')
        tap('[data-listen]')
        pane('picture')
        for quality in ('low', 'high', 'auto', 'medium'):
            tap(f'[data-set-qual={quality}]')
            check(app('settings')['quality'] == quality, 'quality '+quality)
            report['quality'] += 1
        for key in ('showPerfHud', 'reducedMotion'):
            switch(key)
            switch(key)
        shot('05-picture')
        tap('.pref-done')
        report['preferences'] = app('settings')

    def pull(kind, tier, count, paid, name, manual=False):
        hero = kind == 'deity'
        total = 'totalPulls' if hero else 'totalTreasurePulls'
        free = 'freePacks' if hero else 'freeTreasurePacks'
        tap(f'[data-pack-mode={kind}]')
        tap(f'[data-select-{kind}-pack="{tier}"]')
        before = state()
        old = before['save']
        if paid:
            double('#btn-rip-pack')
            if app('save')['jade'] == old['jade']:
                loc('dialog.payment').wait_for()
                shot(name+'-cancel')
                tap('[data-vault-cancel]')
                check(state() == before, name+' cancelled without changes')
                tap('#btn-rip-pack')
                loc('dialog.payment').wait_for()
                rotate()
                shot(name+'-confirm-rotated')
                double('dialog.payment #btn-rip-pack')
                rotate()
            else:
                check(False, name+' second tap on opening button confirmed charge', report['doubles'][-1])
        else:
            double('#btn-rip-pack')
        loc('#btn-reveal-skip').wait_for()
        if not hero and paid:
            page.wait_for_function(
                "()=>document.querySelector('#btn-reveal-next')?.innerText.trim() !== '翻牌' && "
                "!!document.querySelector('#btn-reveal-next')")
            shot(name+'-automatic', 110)
        if manual:
            double('#btn-reveal-next')
            shot(name+'-face', 710)
            rotate()
            shot(name+'-face-rotated')
            rotate()
        tap('#btn-reveal-skip')
        loc('#btn-pack-again').wait_for()
        if manual or paid:
            shot(name+'-rewards', 920)
        now = app('save')
        delta = dict(tier=tier, pulls=now[total]-old[total], rewards=page.locator('[data-reward]').count(),
                     free=old[free][tier]-now[free][tier], charged=old['jade']-now['jade'])
        report['packs'].append(delta)
        check(delta['pulls'] == delta['rewards'] == count and delta['charged'] == paid
              and delta['free'] == int(not paid), name+' receipt', delta)
        tap('#btn-pack-again')

    def grow(kind, unit, milestone):
        nav(kind)
        tap(f'[data-candidate={unit}]')
        tap('[data-book-tab=grow]')
        shot(kind+'-grow')
        check(loc('.growth-controls').evaluate("""e=>{
            const buttons=[...e.querySelectorAll('button')];
            return e.scrollWidth<=e.clientWidth+1 && buttons.every(b=>b.scrollWidth<=b.clientWidth+1
               && b.clientHeight>=31 && b.clientWidth>=31);
        }"""), kind+' quick actions fit')
        tap('.level-range', .91)
        check(loc('[data-purchase]').is_disabled(), kind+' over budget disabled')
        first_step = app('save')[kind][unit]['level'] + 1
        tap(f'.training [data-step-to="{first_step}"]')
        tap('[data-step="1"]')
        tap('[data-step="-1"]')
        rank = 'stars' if kind == 'roster' else 'refine'
        for phase in ('one', 'rapid', 'rank'):
            if phase == 'rank':
                tap(f'.checkpoints [data-step-to="{milestone}"]')
                shot(kind+'-preview')
            before = app('save')
            old = before[kind][unit]['level']
            quote = loc('[data-purchase]').evaluate('e=>({...e.dataset})')
            if phase == 'rapid':
                clicks = double('[data-purchase]')
            else:
                tap('[data-purchase]')
                clicks = [dict(attrs=quote)]
            page.wait_for_timeout(340)
            now = app('save')
            level = now[kind][unit]['level']
            paid = before['gold'] - now['gold']
            prices = [c['attrs'] for c in clicks if 'purchase' in c['attrs']]
            expected = sum((35+5*i if kind == 'roster' else 70+15*i) for i in range(old, level))
            receipt = dict(unit=unit, phase=phase, old=old, level=level, price=paid,
                           rank=now[kind][unit][rank], quotes=prices)
            report['growth'].append(receipt)
            check(prices and int(quote['purchase']) == level and int(quote['from']) == old
                  and expected == paid == int(quote['cost']) and level > old,
                  kind+' '+phase+' balance and target', receipt)
            if phase == 'rank':
                check(level == milestone and receipt['rank'] == 2, kind+' milestone', receipt)
                shot(kind+'-rank', 550)
        rotate()
        shot(kind+'-rotated')
        rotate()
        if loc('[data-book=back]').is_visible():
            tap('[data-book=back]')

    def batch_double():
        # A second tap on a rerendered CTA can buy the *next* level. Record it separately.
        nav('roster')
        tap('[data-candidate=baize]')
        if not loc('[data-purchase]').is_visible():
            tap('[data-book-tab=grow]')
        tap('.checkpoints [data-step-to="10"]')
        shot('batch-quote')
        old = app('save')
        clicks = double('[data-purchase]', gap=85 if w == 320 else 0)
        shot('batch-result', 620)
        now = app('save')
        level = now['roster']['baize']['level']
        prices = [c['attrs'] for c in clicks if 'purchase' in c['attrs']]
        cost = old['gold'] - now['gold']
        report['batch'] = dict(level=level, cost=cost, quotes=prices)
        check(prices and prices[0]['purchase'] == '10' and level == 10
              and cost == int(prices[0]['cost']) == 500,
              'multi-level double tap balance', report['batch'])
        if loc('[data-book=back]').is_visible():
            tap('[data-book=back]')

    def restore(expected, label):
        actual = state()
        changes = {f'{cat}.{k}':[v, actual[cat].get(k)] for cat, data in expected.items()
                   for k, v in data.items() if actual[cat].get(k) != v}
        check(actual == expected, label, changes)

    def reload(label):
        before = state()
        report['trace'].append(page.evaluate('touchJourney'))
        page.reload(wait_until='domcontentloaded')
        page.wait_for_function(READY, timeout=30000)
        report['reloads'] += 1
        restore(before, label)

    try:
        page.goto(origin, wait_until='domcontentloaded')
        page.wait_for_function(READY, timeout=30000)
        shot('01-home', 720)
        first = state()
        assert first['save']['slotIndex'] == 0 and first['save']['totalPulls'] == 0
        for i in range(rounds):
            for screen in ('campaign', 'packs', 'roster', 'treasures', 'title'):
                nav(screen)
                if not i and screen == 'campaign':
                    shot('01-campaign', 480)
        restore(first, 'navigation unchanged')
        settings()
        reload('settings recovered after reload')
        nav('packs')
        pull('deity', 'primordial', 5, 0, '06-scroll', True)
        pull('deity', 'primordial', 5, 420, '07-paid-scroll')
        check(loc('#btn-rip-pack').is_disabled(), 'insufficient jade')
        nav('roster')
        nav('packs')
        tap('[data-open-modal=settings]')
        switch('fastReveal')
        pane('picture')
        switch('reducedMotion')
        pane('sound')
        switch('muted')
        tap('.pref-close')
        for i in range(3):
            pull('treasure', 'postnatal', 3, 120 if i == 2 else 0, f'08-box-{i+1}')
        check(loc('#btn-rip-pack').is_disabled(), 'insufficient jade for box')
        reload('all draws and changed settings restored')
        grow('roster', 'nezha', 10)
        grow('treasures', 'fantian_yin', 5)
        batch_double()
        nav('title')
        main = state()
        report['final'] = main
        tap('[data-open-modal=settings]')
        tap('[data-manage]')
        shot('09-slots')
        tap('[data-switch-slot="1"]')
        check(app('save')['slotIndex'] == 1 and app('save')['totalPulls'] == 0, 'new empty slot')
        reload('active slot two remembered')
        tap('[data-open-modal=slots]')
        tap('[data-switch-slot="0"]')
        restore(main, 'slot one recovered')
        reload('active slot one remembered')
        restore(main, 'all settings and saved progress match')
        shot('10-reloaded', 800)
        nav('roster')
        tap('[data-candidate=nezha]')
        tap('[data-book-tab=grow]')
        check(loc('[data-purchase]').get_attribute('data-from') == '10', 'level 10 visible')
        shot('11-reread')
    except Exception:
        report['errors'].append(traceback.format_exc())
        print(report['errors'][-1], flush=True)
        try:
            shot('failure')
        except Exception:
            pass
    finally:
        try:
            report['trace'].append(page.evaluate('touchJourney'))
        except Exception:
            pass
        ctx.close()
        report['seconds'] = round(time.monotonic()-start, 2)
        (out/'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding='utf8')
    print(out.name, report['seconds'], 's', report['taps'], 'taps,', len(report['errors']), 'errors,',
          len(report['flags']), 'flags', flush=True)
    return not report['flags'] and not report['errors']


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('--url', default='http://127.0.0.1:5177/')
    cli.add_argument('--out', type=Path, default=Path('output/playwright/v7/touch-journey')/time.strftime('%Y%m%d-%H%M%S'))
    cli.add_argument('--sizes', default='390x844,320x568,844x390')
    cli.add_argument('--rounds', type=int, default=3)
    args = cli.parse_args()
    if not args.url.startswith('http://127.0.0.1:'):
        cli.error('Use a local instance')
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome', args=['--enable-webgl', '--ignore-gpu-blocklist'])
        try:
            results = [walk(browser, args.url, args.out/size, *map(int, size.split('x')), args.rounds)
                       for size in args.sizes.split(',')]
        finally:
            browser.close()
    raise SystemExit(0 if all(results) else 1)
