"""Import an endgame save into an empty slot and play the first field note."""
import json
import sys
from pathlib import Path
from v3_film import local_web, sync_playwright

web, dest = map(Path, sys.argv[1:3])
dest.mkdir(parents=True, exist_ok=True)
errors = []
with local_web(web.resolve()) as url, sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome', args=['--enable-webgl', '--ignore-gpu-blocklist'])
    p = b.new_page(viewport={'width':390,'height':844}, has_touch=True, is_mobile=True, locale='zh-CN')
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    p.set_default_timeout(12000)

    def tap(selector):
        p.locator(selector+':visible').first.tap()

    def snap(name):
        p.wait_for_timeout(260)
        p.screenshot(path=dest/(name+'.jpg'), quality=94)

    try:
        p.goto(url, wait_until='domcontentloaded')
        p.wait_for_function('window.__MYTHBORNE__?.gl.isReady()')
        p.evaluate('window.a=__MYTHBORNE__; true')
        tap('[data-open-modal=settings]')
        tap('[data-manage]')
        assert '空白存档' in p.locator('.profile').nth(1).inner_text()
        with p.expect_file_chooser() as file:
            tap('[data-import="1"]')
        file.value.set_files('docs/Mythborne-V5-Endgame.json')
        tap('[data-accept]')
        p.wait_for_function('a.save.slotIndex===1')
        tap('[data-nav=campaign]')
        tap('#btn-auto-form')
        tap('[data-rec-mode=meta_top]')
        tap('[data-rec-idx="0"]')
        tap('[data-rec-scope=full]')
        preview = p.locator('.rec-overview .power-pair b').inner_text()
        tap('[data-plan=adopt]')
        team = p.evaluate('a.save.formation')
        assert team == ['laojun','donghuang','yuanshi','hongjun','luohou','nuwa'], team
        # The top line rolls to the new value before settling.
        p.wait_for_function("v=>document.querySelector('[data-squad-total]').innerText===v",arg=preview)
        snap('adopted')
        if p.evaluate('a.battleAutoPlay'):
            tap('[data-plan=mode]')
        p.evaluate('a.settings.battleSpeed=2')
        tap('#btn-launch-battle')
        p.wait_for_function("a.screen==='battle'&&!a.arrival.active&&!a.choreo.isBusy()")
        for hero, w, h in [('luohou',390,844), ('donghuang',844,390)]:
            p.set_viewport_size({'width':w,'height':h})
            p.wait_for_timeout(350)
            selector = '.battle-unit-ov.player[data-uid$="_'+hero+'"]'
            assert float(p.locator(selector+' .bu-hp-fill').evaluate("x=>x.style.getPropertyValue('--hp')")) > 0
            tap(selector)
            p.wait_for_selector('.dossier-top')
            snap(hero)
            assert '全队攻击 +10%' in p.locator('.battle-alert').first.inner_text()
            if hero == 'luohou':
                assert '本轮增伤 +0%' in p.locator('.status-ledger').first.inner_text()
            tap('[data-close-modal]')
        tap('#btn-execute-arena')
        p.wait_for_function('a.choreo.isBusy()')
        p.set_viewport_size({'width':390,'height':844})
        p.wait_for_function('!!a.battleResult||!a.choreo.isBusy()', timeout=90000)
        snap('returned')
        result = p.evaluate("({winner:a.battleResult?.winner, round:a.battleState.round, gl:a.gl.gl.getError()})")
        assert not errors and not result['gl'] and (result.get('winner') or result['round']>1)
        print(team, preview, result)
        (dest/'play.json').write_text(json.dumps(dict(team=team,power=preview,result=result,errors=errors)),encoding='utf8')
    except Exception:
        snap('failure')
        raise
    finally:
        b.close()
