#!/usr/bin/env python3
"""Uncut 1× UI-only manual play, cancelled drag, real cast and return to smart play.

    python -X utf8 scripts/v3_film_manual.py --web output/v3/crown-web --name manual-plus
"""
import argparse
import json
from types import SimpleNamespace
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

from v3_film import ROOT, OUTPUT, verify_web, local_web, setup, select_stage, analyze


def play(page):
    mouse, pause = page.mouse, page.wait_for_timeout

    def cue(title):
        page.evaluate("title=>film.mark('chapter',{title})", title)
        print(title, flush=True)

    def state():
        return page.evaluate("""()=>{const g=window.__MYTHBORNE__, b=g.battleState;
          return {auto:g.battleAutoPlay, speed:g.settings.battleSpeed, cards:b.totalCardsPlayed,
            hand:b.hand.map(c=>c.uid), spirit:b.spirit, round:b.round}}""")

    mode = page.locator('[data-plan=mode]')
    assert mode.get_attribute('aria-pressed') == 'true'
    cue('出征 · 切换手动出牌')
    pause(950)
    mode.hover()
    pause(480)
    mode.click()
    assert mode.get_attribute('aria-pressed') == 'false'
    pause(1850)
    page.locator('#btn-launch-battle').click()
    mouse.move(905, 670)
    card = page.locator('.hand-card.cat-treasure.playable[aria-label^="番天印"]')
    card.wait_for(timeout=8000)
    pause(1620)
    uid = card.get_attribute('data-card-uid')
    x, y = card.locator('.hc-cost').evaluate("""el=>{const r=el.getBoundingClientRect();
        return [Math.round(r.x+r.width/2)+28,Math.round(r.y+r.height/2)+25]}""")
    before = state()
    assert not before['auto'] and before['cards'] == 0 and uid in before['hand']
    cue('悬停看牌 · 番天印')
    mouse.move(x, y, steps=20)
    preview = page.locator('.card-preview-callout')
    preview.wait_for(timeout=2200)
    assert '番天印' in preview.inner_text()
    pause(2450)
    mouse.move(x, 670, steps=15)
    preview.wait_for(state='hidden', timeout=1800)
    pause(840)

    def lift():
        mouse.move(x, y, steps=18)
        pause(360)
        mouse.down()
        mouse.move(x, y-105, steps=12)
        mouse.move(x+76, y-273, steps=18)
        assert page.locator('.dragging.cast-ready').get_attribute('data-card-uid', timeout=1600) == uid

    cue('试拖 · 回到手牌区撤回')
    lift()
    pause(840)
    mouse.move(x, y, steps=27)
    assert page.locator('.dragging.cast-ready').count() == 0
    mouse.up()
    mouse.move(x, 660, steps=14)
    pause(790)
    cancelled = state()
    assert cancelled == before
    cue('手动出牌 · 镇岳翻天')
    lift()
    mouse.move(x+191, y-435, steps=17)
    pause(350)
    mouse.up()
    mouse.move(945, 694, steps=17)
    page.wait_for_function("window.__MYTHBORNE__.battleState.totalCardsPlayed===1", timeout=6000)
    page.wait_for_function("!window.__MYTHBORNE__.choreo.isBusy()", timeout=9000)
    pause(1120)
    played = state()
    assert not played['auto'] and played['cards'] == 1 and uid not in played['hand']
    cue('切回智能出牌 · 继续演武')
    button = page.locator('#btn-toggle-auto')
    button.hover()
    pause(500)
    button.click()
    assert state()['auto']
    mouse.move(1, 1)
    page.wait_for_function("!!window.__MYTHBORNE__.battleResult", timeout=80000)
    cue('首胜 · 迎齐天大圣')
    pause(3100)
    return dict(card=uid, initial=before, cancelled=cancelled, manual=played, final=state())


def run(web, name):
    if not name or any(not (c.isalnum() or c in '-_') for c in name):
        raise ValueError('Expected a fresh folder name')
    fingerprint = verify_web(web)
    cast = dict(stage='1-1', seed=2719)
    options = SimpleNamespace(fresh=True, portrait=False, fps=60, mbps=32, codec='vp9', probe=False)
    out = OUTPUT/name
    if out.exists():
        raise FileExistsError(out)
    errors = []
    with local_web(web) as origin, sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome', headless=True, args=[
            '--enable-webgl', '--ignore-gpu-blocklist', '--auto-accept-this-tab-capture'])
        try:
            context = browser.new_context(viewport=dict(width=1920, height=1080), device_scale_factor=1,
                                          locale='zh-CN', service_workers='block', accept_downloads=True)
            context.route('**/*', lambda r: r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
            page = context.new_page()
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('response', lambda r: errors.append(f'{r.status} {urlparse(r.url).path}') if r.status>=400 else None)
            page.on('console', lambda m: errors.append(m.text[:400]) if m.type=='error' else None)
            setup(page, origin, options, cast)
            # Warm the game in the first slot. Switch through the title's save
            # picker so the recorded slot has never played a battle.
            page.locator('#btn-launch-battle').click()
            page.wait_for_function("!!window.__MYTHBORNE__.battleResult", timeout=80000)
            page.wait_for_timeout(1800)
            page.locator('[data-result-tab="formation"]').click()
            page.locator('[data-nav=title]').first.click()
            page.locator('[data-open-modal=slots]').first.click()
            page.locator('[data-switch-slot="1"]').click()
            page.wait_for_function("window.__MYTHBORNE__.save.slotIndex===1")
            page.locator('[data-nav=campaign]').first.click()
            select_stage(page, cast['stage'])
            initial = page.evaluate("""()=>{const s=window.__MYTHBORNE__.save;
                return {slot:s.slotIndex,battles:s.totalBattles,formation:s.formation,cleared:s.clearedStages}}""")
            assert initial['battles'] == 0 and not initial['cleared']
            assert len(context.pages) == 1 and page.url == origin+'/' and not errors
            page.evaluate("() => film.acquire()")
            page.wait_for_timeout(4000)
            page.evaluate("() => film.start()")
            manual = play(page)
            with page.expect_download(timeout=60000) as download:
                log = page.evaluate("() => film.finish()")
            movie = out/'master.webm'
            file = download.value
            if file.suggested_filename != movie.name or not file.url.startswith('blob:'+origin+'/'):
                raise RuntimeError('Unexpected download')
            out.mkdir(exist_ok=False, parents=True)
            file.save_as(movie)
            assert movie.stat().st_size == log['bytes']
            log.update(browser=browser.version, options=vars(options), buildSha256=fingerprint,
                       initial=initial, manual=manual)
            log['errors'].extend(errors)
        finally:
            browser.close()
    chapters = [[round((m['ms']-log['recording'])/1000, 2), m['title']]
                for m in log['marks'] if m['name']=='chapter']
    chapters[0][0] = 0
    summary = analyze(movie, log)
    summary.update(manual=manual, buildSha256=fingerprint)
    for stem, obj in [('timeline',log), ('summary',summary), ('chapters',chapters)]:
        (out/(stem+'.json')).write_text(json.dumps(obj, ensure_ascii=False), encoding='utf-8')
    battle = log['battle']
    print(chapters, battle, summary['video'], summary['sound'], log['errors'], flush=True)
    assert not log['errors'] and not battle['glError'] and battle['settled'] and battle['cards'] > 1
    assert battle['winner'] == 'player' and battle['wins'] == battle['battles'] == 1
    assert battle['stage'] == cast['stage'] and battle['seed'] == cast['seed']
    assert manual['final']['speed'] == 1 and manual['final']['auto']


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--web', default='output/v3/crown-web')
    parser.add_argument('--name', default='manual-plus')
    args = parser.parse_args()
    run((ROOT/args.web).resolve(), args.name)
