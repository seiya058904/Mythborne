"""Exercise the production battle controls in isolated Chrome contexts.

python scripts/v7_speed.py output/v7/web-r2 --run r2
Only the battle seed is pinned. All transitions and card plays use the UI.
"""
import argparse
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
from v3_film import local_web


SAVE = """() => {
 const s = a.save;
 return {slot:s.slotIndex, battles:s.totalBattles, wins:s.totalWins, floor:s.endlessFloor,
   gold:s.gold,jade:s.jade,source:s.daoSource,claimed:s.claimedRewards.length,
   team:s.formation, relics:s.equippedTreasures, deck:s.deckScrolls, packs:s.freePacks,
   gifts:s.freeTreasurePacks, cleared:s.clearedStages, scrolls:s.unlockedScrolls};
}"""
PAUSE = """() => ({time:a.battleTime,queue:a.choreo.queue.length,wait:a.choreo.waitTimer,
 action:a.choreo.action?.time, round:a.battleState.round,seed:a.battleState.rngState,
 cards:a.battleState.totalCardsPlayed,draw:a.battleState.drawPile.length,
 flight:a.handFan.isCardInFlight(),result:!!a.battleResult})"""


def verify(browser, origin, folder, mode, seed):
    ctx = browser.new_context(viewport={'width': 1366, 'height': 768})
    p = ctx.new_page()
    p.set_default_timeout(18000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('console', lambda msg: errors.append(msg.text[:350]) if msg.type == 'error' else None)
    p.on('response', lambda r: errors.append(f'{r.status} {r.url}') if r.status >= 400 else None)
    record = {'mode': mode, 'seed': seed, 'errors': errors, 'pauses': [], 'switches': []}

    def click(selector):
        p.locator(selector + ':visible').first.click()

    def ready():
        p.wait_for_function("window.__MYTHBORNE__?.gl?.isReady() && !document.querySelector('#opening')?.open")
        p.evaluate("window.a=window.__MYTHBORNE__;true")

    def speed(n):
        click(f'[data-set-speed="{n}"]')
        assert p.evaluate('a.settings.battleSpeed') == n
        record['switches'].append(p.evaluate('({rate:a.settings.battleSpeed, round:a.battleState.round})'))

    def paused(label):
        p.wait_for_function("a.modal!=='none' && document.querySelector('dialog[open]')")
        before = p.evaluate(PAUSE)
        p.wait_for_timeout(500)
        after = p.evaluate(PAUSE)
        record['pauses'].append([label, before, after])
        assert before == after, label

    def check_detached_hud():
        # A cached illustration must not keep the retired button and arena alive.
        refs = p.evaluate("""() => ({
          plates:a.battleUnitDomMap.size, cards:a.handFan.cards.size,
          dock:!!a.handFan.container, scroll:!!(a.scroll.host || a.scroll.inscription),
          aim:!!a.handFan.arc.svg.parentNode, animating:a.handFan.arc.rafId!==null,
          paintings:window.inkRefs.filter(ref=>ref.deref()?.parentElement).length,
        })""")
        record.setdefault('retired',[]).append(refs)
        assert not any(refs.values()),refs

    def settled(before, first):
        p.wait_for_function("!!a.battleResult && !!document.querySelector('.settlement')", timeout=80000)
        check_detached_hud()
        result = p.evaluate('a.battleResult')
        after = p.evaluate(SAVE)
        assert result['winner'] == 'player'
        prize = result['reward']
        assert prize['firstClear'] == first and not prize.get('alreadyClaimed')
        for key in ['battles','wins','claimed']:
            assert after[key] == before[key] + 1, key
        for key in ['gold','jade','source']:
            assert after[key] == before[key] + prize.get(key,0), key
        for key,gift in [('packs','bonusPack'),('gifts','bonusTreasurePack')]:
            expected = dict(before[key])
            if prize.get(gift):
                expected[prize[gift]] += 1
            assert after[key] == expected
        assert after['floor'] == before['floor'] + int(first)
        assert after['cleared'].count('endless-20') == 1
        assert after['team'] == before['team'] and after['deck'] == before['deck'] and after['relics'] == before['relics']
        click('[data-measure=shielded]')
        assert p.locator('.settlement').get_attribute('data-score') == 'shielded'
        p.wait_for_timeout(350)
        assert p.evaluate(SAVE) == after
        return result, after

    try:
        p.goto(origin, wait_until='domcontentloaded')
        ready()
        record['build'] = p.evaluate("document.querySelector('script[src]').src.split('/').at(-1)")
        click('[data-open-modal=settings]')
        click('[data-manage]')
        assert '空白存档' in p.locator('.profile').nth(1).inner_text()
        with p.expect_file_chooser() as chooser:
            click('[data-import="1"]')
        chooser.value.set_files('docs/Mythborne-V5-Endgame.json')
        click('[data-accept]')
        p.wait_for_function('a.save.slotIndex===1')
        original = record['before'] = p.evaluate(SAVE)
        click('[data-open-modal=settings]')
        rate = 1 if mode == 'switch' else 3
        click(f'[data-pref-speed="{rate}"]')
        if p.evaluate('a.settings.autoPlayCards') != (mode != 'manual'):
            click('#set-auto')
        click('[data-close-modal]')
        click('[data-nav=campaign]')
        p.wait_for_selector('#btn-launch-battle:visible')
        p.evaluate("""seed=>{
          window.inkRefs=[];
          const seen=new WeakSet();
          new MutationObserver(()=>{
            for(const canvas of document.querySelectorAll('.hand-card canvas.hc-illustration')){
              if(seen.has(canvas))continue;
              seen.add(canvas);
              window.inkRefs.push(new WeakRef(canvas));
            }
          }).observe(a.uiLayer,{childList:true,subtree:true});
          const start=a.startBattle.bind(a);
          a.startBattle=stage=>start(stage,seed);
        }""", seed)
        click('#btn-launch-battle')
        p.wait_for_function("a.screen==='battle' && a.battleState?.stageId==='endless-20'")
        if mode == 'switch':
            p.wait_for_function('a.playingRound && !!a.choreo.action', timeout=45000)
            speed(2)
            click('#btn-war-room')
            paused('mid-action')
            click('[data-close-modal]')
            click('#btn-toggle-auto')
            assert not p.evaluate('a.battleAutoPlay')
            speed(3)
            p.wait_for_function("a.battleState.round===2 && !a.choreo.isBusy() && !a.handFan.isCardInFlight()")
            assert p.evaluate("!a.presentationSnap && !a.choreo.activeBanner && !a.fx.actionFrame && !document.querySelector('#btn-execute-arena').disabled")
            speed(1)
            click('#btn-toggle-auto')
            p.wait_for_function('!!a.choreo.action || a.handFan.isCardInFlight()', timeout=24000)
            click('.battle-controls [data-open-modal=settings]')
            paused('return-to-normal')
            click('[data-pref-speed="3"]')
            click('[data-close-modal]')
            record['settingsCooldown'] = p.evaluate('a.autoPlayCooldown')
            assert record['settingsCooldown'] <= 0
        if mode == 'manual':
            p.wait_for_function("a.battleState.phase==='player_planning' && !a.battleAutoPlay")
            click('#btn-open-draw-pile')
            paused('piles')
            click('[data-close-modal]')
            p.locator('.hand-card').first.press('Enter')
            click('[data-card-order=tuck]')
            assert p.evaluate('a.battleState.tuckUsedThisRound')
            p.locator('.hand-card:not(.unplayable)').first.press('Enter')
            assert not p.locator('[data-card-order=tuck]').count()
            click('[data-card-order=play]')
            p.wait_for_function('a.battleState.totalCardsPlayed===1 && !a.handFan.isCardInFlight() && !a.choreo.isBusy()')
            click('#btn-execute-arena')
            p.wait_for_function('a.battleState.round===2 && !a.choreo.isBusy()')
            p.wait_for_timeout(650)
            assert p.evaluate('a.battleState.round===2 && !a.battleState.tuckUsedThisRound && a.battleState.totalCardsPlayed===1')
            speed(1)
            click('#btn-execute-arena')
            p.wait_for_function('!!a.choreo.action')
            click('#btn-retreat')
            paused('retreat')
            click('[data-retreat]')
            p.wait_for_function("a.screen==='campaign'")
            check_detached_hud()
            expected = {**original, 'battles': original['battles']+1}
            assert p.evaluate(SAVE) == expected
        else:
            record['result'], expected = settled(original, True)
            if mode == 'turbo':
                click('#btn-retry-battle')
                p.wait_for_function("n=>a.save.totalBattles===n && a.battleState?.stageId==='endless-20'",arg=original['battles']+2)
                record['replay'], expected = settled(expected, False)
                assert record['result']['report'] == record['replay']['report']
        assert p.evaluate("inkRefs.length>0"), 'No hand paintings mounted'
        record['after'] = expected
        p.reload(wait_until='domcontentloaded')
        ready()
        record['reload'] = p.evaluate(SAVE)
        assert expected == record['reload']
        assert p.evaluate('[a.settings.battleSpeed,a.settings.autoPlayCards]') == ([1,False] if mode == 'manual' else [3,True])
        assert not errors, errors
        print(mode, 'pass', record['build'], len(record['pauses']), 'pauses', flush=True)
        return record
    except Exception:
        record['failure'] = p.evaluate("({screen:a.screen,modal:a.modal,msg:document.body.innerText.slice(-550)})")
        p.screenshot(path=folder / (mode+'-failure.png'))
        raise
    finally:
        (folder / (mode+'.json')).write_text(json.dumps(record, ensure_ascii=False, indent=2), encoding='utf8')
        ctx.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('web', type=Path)
    parser.add_argument('--run', default='trial')
    parser.add_argument('--seed', type=int, default=3201)
    args = parser.parse_args()
    if not args.run.replace('-', '').isalnum():
        parser.error('Give the run a new alphanumeric name')
    folder = Path('output/v7/speed') / args.run
    folder.mkdir(parents=True, exist_ok=False)
    with local_web(args.web.resolve()) as origin, sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome', args=['--enable-webgl','--ignore-gpu-blocklist'])
        try:
            run = {mode:verify(browser, origin, folder, mode, args.seed) for mode in ['turbo','manual','switch']}
            assert run['turbo']['result'] == run['switch']['result'], 'Playback changed settlement'
            print('Identical settlement and rewards after switching speeds')
        finally:
            browser.close()
