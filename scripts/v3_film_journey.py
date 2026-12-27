#!/usr/bin/env python3
"""Exercise both onboarding and a full collection through real buttons.

Use v3_film_cast.js and v3_film_gallery.js for --cast. With --record the
entire route is one Chrome tab recording, through the game mixer only.
Otherwise save stills. Reload is verified outside capture because navigation
destroys the tab's MediaRecorder. Test pages can only access this build.
"""
import argparse
import json
import re
from playwright.sync_api import sync_playwright
from v3_film import CODECS, OUTPUT, ROOT, analyze, local_web, verify_web
from v3_film_present import READY, SOUND_READY, write


def integer(text):
    return int(re.sub('[^0-9]', '', text))


def state(pg):
    return pg.evaluate("""()=>{
      const s=window.__MYTHBORNE__.save;
      return {gold:s.gold,jade:s.jade,formation:s.formation,relics:s.equippedTreasures,
        deck:s.deckScrolls,heroes:s.roster,inventory:s.treasures,clears:s.clearedStages,
        pulls:s.totalPulls,battles:s.totalBattles,
        power:document.querySelector('[data-squad-total]')?.textContent};
    }""")


class Pilgrimage:
    def __init__(self, page, folder, record):
        self.p = page
        self.folder = folder
        self.record = record
        self.notes = []

    def mark(self, name, delay=0):
        p = self.p
        p.evaluate("key=>film.mark(key)", name)
        print(name, flush=True)
        if delay:
            p.wait_for_timeout(delay if self.record else min(delay, 630))
        status = p.evaluate("""()=>{
          const g=window.__MYTHBORNE__, read=q=>document.querySelector(q)?.innerText;
          return {screen:g.screen,stage:g.battleStage?.id,total:read('[data-squad-total]'),
            card:read('[data-power]'),notice:read('.power-ink'),spend:g.save.gold,
            name:read('.entry-title h2'),scroll:document.querySelector('.reading')?.scrollTop,
            forecast:read('.power-compare'),time:performance.now()};
        }""")
        self.notes.append(dict(key=name, **status))
        if not self.record:
            p.screenshot(path=self.folder/(name+'.png'))

    def click(self, selector, name, delay=940):
        button = self.p.locator(selector+':visible').first
        button.scroll_into_view_if_needed()
        if self.record:
            button.hover()
            self.p.wait_for_timeout(125)
        button.click(delay=63 if self.record else 12)
        self.mark(name, delay)

    def total(self):
        return integer(self.p.locator('[data-squad-total]').first.text_content())

    def confirm(self, selector, name, forecast='.proposal'):
        p = self.p
        row = p.locator(forecast+' .power-compare')
        before = integer(row.locator('del').text_content())
        after = integer(row.locator('b').text_content())
        assert before == self.total() and before != after
        self.click(selector, name, 465)
        p.wait_for_function("""goal=>Number(document.querySelector('[data-squad-total]')
           .textContent.replaceAll(',',''))===goal""", arg=after)
        drum = p.locator('.power-digits strong.counting')
        assert drum.count() and drum.evaluate("e=>getComputedStyle(e).backgroundImage==='none'")
        assert integer(drum.text_content()) == after
        self.mark(name+'-land', 1470 if self.record else 130)
        assert self.total() == after
        return (before,after)

    def read_both(self, name):
        p = self.p
        reader = p.locator('.reading')
        overflow = reader.evaluate('e=>e.scrollHeight-e.clientHeight')
        assert overflow > 0, (name,overflow)
        reader.hover()
        steps = max(1, round(overflow/(reader.bounding_box()['height']*.7)))
        for i in range(steps):
            p.mouse.wheel(0, int(overflow/steps)+8)
            p.wait_for_timeout(830 if self.record else 175)
        self.mark(name+'-end', 1180)
        assert reader.evaluate('e=>e.scrollHeight-e.scrollTop-e.clientHeight<4')
        p.mouse.wheel(0, -overflow-20)
        p.wait_for_timeout(485)

    def train(self, screen, id_, target):
        self.click(f'[data-nav={screen}]', screen)
        self.click(f'[data-candidate={id_}]', id_, 1400)
        self.click('[data-book-tab=grow]', id_+'-forecast', 1650)
        button = f'[data-purchase="{target}"]'
        fee = int(self.p.locator(button).get_attribute('data-cost'))
        old = state(self.p)
        self.confirm(button, id_+'-gain', '.estimate')
        now = state(self.p)
        assert old['gold'] - now['gold'] == fee
        assert now['heroes' if screen=='roster' else 'inventory'][id_]['level'] == target

    def mature(self):
        p = self.p
        initial = state(p)
        assert len(initial['heroes']) == 26 and len(initial['inventory']) == 24
        self.click('[data-show=next]', 'showcase', 1530)
        self.click('[data-nav=campaign]', 'camp', 1770)
        self.click('[data-pick=deity][data-pick-slot="5"]', 'party')
        self.click('[data-candidate=yunxiao]', 'compare-hero', 1150)
        self.read_both('compare-hero')
        self.click('.ledger-buttons [data-book=cancel]', 'cancel')
        assert state(p) == initial
        self.click('[data-pick=deity][data-pick-slot="5"]', 'party-again', 490)
        self.click('[data-candidate=yunxiao]', 'replace-hero')
        self.confirm('[data-book=commit]', 'formation')
        assert state(p)['formation'][5] == 'yunxiao'
        prior = state(p)
        self.click('[data-pick=treasure][data-pick-slot="0"]', 'relics')
        self.click('[data-book=filters]', 'filter')
        self.click('[data-facet=tier][data-pick=混沌]', 'choose-chaos', 630)
        self.click('[data-book=apply]', 'filtered')
        self.click('[data-candidate=jade_disc_fate]', 'compare-disc', 1360)
        self.read_both('compare-disc')
        self.click('[data-book-tab=detail]', 'inspect-disc', 1200)
        self.click('.ledger-buttons [data-book=cancel]', 'decline')
        assert state(p) == prior
        self.click('[data-pick=treasure][data-pick-slot="0"]', 'relics-again', 515)
        self.click('[data-candidate=jade_disc_fate]', 'replace-disc')
        self.confirm('[data-book=commit]', 'equip')
        assert state(p)['relics'][0]=='jade_disc_fate'
        self.train('roster','yunxiao',20)
        # Consecutive real purchases. Don't block between ranks for particle effects.
        before = state(p)
        fees = 0
        for rank in (21,22,23):
            buy = p.locator(f'[data-purchase="{rank}"]')
            fees += int(buy.get_attribute('data-cost'))
            buy.click(delay=55)
            p.wait_for_timeout(158)
        self.mark('streak', 381)
        p.wait_for_timeout(540)
        assert state(p)['gold'] == before['gold'] - fees
        assert state(p)['heroes']['yunxiao']['level'] == 23
        self.click('.growth-record summary', 'attributes', 1570)
        self.train('treasures','jade_disc_fate',15)
        self.click('[data-book-tab=detail]', 'reading')
        self.click('[data-book=expand]', 'disc', 870)
        box = p.locator('#showpiece-slot').bounding_box()
        for fraction in (.23,.85,.5):
            p.mouse.move(box['x']+box['width']*fraction,box['y']+box['height']*.55,steps=27)
            p.wait_for_timeout(260)
        self.click('[data-room=pixel]', 'original', 1170)
        self.click('[data-room=pixel]', 'foil')
        self.click('.room-keys [data-room=flip]', 'back', 1200)
        self.click('[data-room=exit]', 'exit', 580)
        self.click('[data-open-modal=power]', 'ledger', 1840)
        assert self.total() == integer(p.locator('.power-overview strong').inner_text())
        if not p.locator('.tactics-account[open]').count():
            p.locator('.tactics-account summary').click()
        cards = p.locator('.power-deck>div')
        assert cards.count() == 12
        assert sum(map(integer, cards.locator('b').all_text_contents())) == integer(p.locator('.tactics-account summary b').inner_text())
        cards.last.scroll_into_view_if_needed()
        self.mark('powers', 1550)
        p.keyboard.press('Escape')
        self.click('[data-nav=campaign]', 'camp-return')
        self.click('[data-camp-tab=deck]', 'deck')
        prior = state(p)
        self.click('[data-pick=scroll][data-pick-slot="0"]', 'breath', 1320)
        self.click('[data-scroll-pair=array_jiuqu]', 'array', 1770)
        self.click('[data-scroll-pair=guard_dinghai]', 'guard', 1560)
        self.click('.ledger-buttons [data-book=cancel]', 'intact')
        assert state(p) == prior
        self.click('[data-camp-tab=synergy]', 'synergy', 1240)
        self.click('[data-camp-tab=formation]', 'ready', 1720)

    def fresh(self):
        p = self.p
        initial = state(p)
        assert initial['battles'] == 0 and not initial['clears'] and not initial['heroes'].get('sun_wukong')
        self.click('[data-nav=campaign]', 'camp', 2140)
        self.click('#btn-launch-battle', 'start', 710)
        p.mouse.move(1, 1)
        assert p.evaluate("window.__MYTHBORNE__.battleStage.id==='1-1'")
        p.wait_for_selector('[data-result-companion=sun_wukong]',timeout=85000)
        self.mark('settlement', 2280)
        first = state(p)
        reward = p.evaluate('window.__MYTHBORNE__.battleResult.reward')
        assert reward['companion']=='sun_wukong' and first['battles']==1
        for token in ('gold','jade'):
            assert first[token]==initial[token]+reward[token]
        self.click('[data-result-companion=sun_wukong]', 'recruit', 1640)
        self.click('[data-destiny=sun_wukong]', 'future', 1560)
        self.click('[data-form=old]', 'present', 1000)
        self.click('[data-form=new]', 'buddha', 1640)
        self.click('[data-rite-act=next]', 'path', 1060)
        self.click('.checkpoints [data-step-to="10"]', 'advance', 1270)
        cost = int(p.locator('[data-purchase="10"]').get_attribute('data-cost'))
        self.click('[data-purchase="10"]', 'rank', 596)
        p.wait_for_timeout(1840 if self.record else 540)
        trained = state(p)
        assert trained['heroes']['sun_wukong']['level']==10 and trained['gold']==first['gold']-cost
        self.click('[data-book=equip]', 'compare', 1480)
        self.confirm('[data-book=commit]', 'join')
        assert 'sun_wukong' in state(p)['formation']
        self.click('[data-nav=packs]', 'vault', 1540)
        target = p.locator('.rip-target')
        b = target.bounding_box()
        x,y = b['x']+b['width']*.27,b['y']+b['height']*.51
        p.mouse.move(x,y)
        p.mouse.down()
        for i in range(1,37):
            p.mouse.move(x+min(235,b['width']*.82)*i/37,y-i*.14)
            p.wait_for_timeout(14)
        p.mouse.up()
        p.wait_for_function("window.__MYTHBORNE__.packSession.phase==='revealing'")
        self.mark('sealed', 580)
        self.click('#btn-reveal-next', 'opening', 1540)
        p.wait_for_function('window.__MYTHBORNE__.packSession.announced')
        assert state(p)['pulls'] > trained['pulls']
        self.click('#btn-reveal-skip', 'harvest', 1990)
        new_id = p.locator('[data-reward]').first.get_attribute('data-reward')
        self.click('[data-reward]', 'newcomer', 1540)
        assert p.evaluate('window.__MYTHBORNE__.book.id') == new_id
        self.click('[data-nav=campaign]', 'rejoin', 1230)
        self.click('[data-open-modal=settings]', 'settings', 1520)
        self.click('[data-close-modal]', 'next', 1240)


def run(args):
    web = (ROOT / args.web).resolve()
    fingerprint = verify_web(web)
    seed = 3336
    profile = None
    if args.cast:
        profile = json.loads((OUTPUT/args.cast/'gallery.json').read_text(encoding='utf8'))
    folder = OUTPUT/args.name
    folder.mkdir(parents=True, exist_ok=False)
    if profile:
        write(folder/'fixture.json',profile)
    report = dict(buildSha256=fingerprint,recorded=args.record,steps=[],errors=[],seed=None if profile else seed)
    errors = report['errors']
    with local_web(web) as origin, sync_playwright() as pw:
        flags = ['--enable-webgl','--ignore-gpu-blocklist','--auto-accept-this-tab-capture']
        browser = pw.chromium.launch(channel='chrome',headless=True,args=flags)
        context = browser.new_context(viewport={'width':1920,'height':1080},device_scale_factor=1,
                                      service_workers='block', accept_downloads=args.record, locale='zh-CN')
        context.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
        p = context.new_page()
        p.set_default_timeout(7500)
        p.set_default_navigation_timeout(27000)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('console',lambda m:errors.append(m.text[:300]) if m.type=='error' else None)
        p.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
        if profile:
            p.add_init_script(f"""if(location.origin==={json.dumps(origin)}&&!localStorage.getItem('mythborne_save_v1_slot_0'))
              localStorage.setItem('mythborne_save_v1_slot_0',{json.dumps(json.dumps(profile))});""")
        tour = Pilgrimage(p, folder, args.record)
        try:
            p.goto(origin,wait_until='domcontentloaded')
            p.wait_for_function(READY,timeout=27000)
            p.keyboard.press('Shift')  # unlock public game mixer, with no gameplay action
            p.wait_for_function(SOUND_READY,timeout=27000)
            p.evaluate("() => document.fonts.ready.then(()=>true)")
            init = (ROOT/'scripts/v3_film_capture.js').read_text(encoding='utf-8')
            info = p.evaluate(init,dict(seed=seed,stage='1-1',width=1920,height=1080,fps=60,
                                      bitrate=25_000_000,codec=CODECS['vp9'],probe=True))
            report.update(browser=browser.version,renderer=info['renderer'],initial=state(p))
            if args.record:
                assert info['supported']
                p.evaluate("() => film.acquire()")
                p.wait_for_timeout(2300)
                p.evaluate("() => film.prime()")
                p.evaluate("() => film.start()")
            tour.mark('title', 1680)
            if profile:
                tour.mature()
            else:
                tour.fresh()
            assert p.evaluate('window.__MYTHBORNE__.gl.gl.getError()')==0
            report['placed'] = state(p)
            assert len(context.pages)==1 and p.url==origin+'/'
            if args.record:
                movie = folder/'master.webm'
                with p.expect_download(timeout=50000) as dl:
                    log = p.evaluate("() => film.finish()")
                d = dl.value
                assert d.suggested_filename == movie.name and d.url.startswith('blob:'+origin+'/')
                d.save_as(movie)
                assert movie.stat().st_size==log['bytes']
                log.update(buildSha256=fingerprint,browser=browser.version)
                log['errors'].extend(errors)
                write(folder/'timeline.json',log)
                assert not log['errors']
            p.reload(wait_until='domcontentloaded')
            p.wait_for_function(READY,timeout=27000)
            p.wait_for_timeout(770)
            report['loaded']=state(p)
            p.screenshot(path=folder/'reload.png')
            assert report['loaded']==report['placed']
            p.locator('[data-nav=campaign]').first.click()
            p.wait_for_timeout(660)
            assert state(p)==report['placed']
            p.screenshot(path=folder/'resume.png')
            assert not errors, errors
        except Exception as exc:
            p.screenshot(path=folder/'interrupted.png')
            errors.append(str(exc)[:480])
            raise
        finally:
            report['steps']=tour.notes
            write(folder/'journey.json',report)
            browser.close()
    if args.record:
        summary = analyze(movie,log)
        summary['chapters']=[(round((m['ms']-log['recording'])/1000,2),m['name']) for m in log['marks']
                             if m['ms']>=log['recording'] and m['name'] in {row['key'] for row in tour.notes}]
        write(folder/'summary.json',summary)
        print(summary['duration'],summary['video'],summary['sound'])
    print('Reload verified',report['initial']['power'],'->',report['loaded']['power'],fingerprint)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--web',required=True)
    parser.add_argument('--name',required=True)
    parser.add_argument('--record',action='store_true')
    parser.add_argument('--cast',help='Use the full collection from this casting folder instead of a new game.')
    opts = parser.parse_args()
    if any(not re.fullmatch('[a-zA-Z0-9_-]+',s) for s in [opts.name,opts.cast or 'guest']):
        parser.error('Choose separate named folders')
    run(opts)
