"""Play the collection, growth and formation flows in isolated Chrome profiles.

Run from the repository root with built Vite trees. Each import explicitly
checks slot 2 is blank. The comparison measures trusted events to the second
animation frame callback, a scheduling proxy rather than displayed frame time.
"""
from __future__ import annotations

import argparse
import hashlib
import json
from contextlib import contextmanager
from math import ceil
from pathlib import Path
from statistics import median

from v3_film import local_web, sync_playwright


HEIGHT = {320: 568, 390: 844, 568: 320, 844: 390, 1440: 810}
READY = 'window.__MYTHBORNE__?.gl.isReady() && !document.querySelector("#opening").open'
ENDGAME = Path('docs/Mythborne-V5-Endgame.json')


def import_rehearsal(page, hit, source):
    hit('[data-open-modal=settings]')
    hit('[data-manage]')
    assert '空白存档' in page.locator('.profile').nth(1).inner_text()
    with page.expect_file_chooser() as chooser:
        hit('[data-import="1"]')
    chooser.value.set_files(source)
    hit('[data-accept]')
    page.wait_for_function('a.save.slotIndex===1')


@contextmanager
def play(browser, web, width, *, cpu=1, imported=False, calm=False):
    touch = width < 960
    with local_web(web.resolve()) as origin:
        ctx = browser.new_context(
            viewport=dict(width=width, height=HEIGHT[width]), device_scale_factor=2 if touch else 1,
            has_touch=touch, is_mobile=touch, locale='zh-CN',
            reduced_motion='reduce' if calm else 'no-preference',
        )
        try:
            page = ctx.new_page()
            errors = []
            page.on('pageerror', lambda exc: errors.append(str(exc)))
            page.on('response', lambda r: errors.append([r.status, r.url]) if r.status >= 400 else None)
            page.on('console', lambda msg: errors.append(msg.text[:250]) if msg.type == 'error' else None)
            page.set_default_timeout(18000)
            cdp = ctx.new_cdp_session(page)
            if cpu > 1:
                cdp.send('Emulation.setCPUThrottlingRate', {'rate': cpu})
            page.add_init_script("""if (!localStorage.getItem('mythborne_settings_v1'))
                localStorage.setItem('mythborne_settings_v1', JSON.stringify({quality:'high'}))""")
            page.goto(origin, wait_until='domcontentloaded')
            page.wait_for_function(READY)
            page.evaluate('window.a=__MYTHBORNE__;true')

            def hit(selector):
                el = page.locator(selector + ':visible').first
                (el.tap if touch else el.click)()

            if imported:
                import_rehearsal(page, hit, ENDGAME)
            metadata = page.evaluate("""()=>({
              build:document.querySelector('script[src]').src.split('/').at(-1),
              renderer:a.gl.gpuRenderer, dpr:devicePixelRatio
            })""")
            yield page, hit, cdp, metadata
            assert not errors, errors
            assert page.evaluate('__MYTHBORNE__.gl.gl.getError()') == 0
            assert page.evaluate('__MYTHBORNE__.gl.getPerfSnapshot().qualityTier') == 'high'
        finally:
            ctx.close()


def point(page, selector):
    return page.locator(selector + ':visible').first.evaluate("""el=>{
        const b=el.getBoundingClientRect();
        return [Math.floor(b.x+b.width/2), Math.floor(b.y+b.height/2)];
    }""")


def send(page, cdp, touch, phase, position):
    x, y = position
    if touch:
        cdp.send('Input.dispatchTouchEvent', dict(
            type='touch' + phase,
            touchPoints=[] if phase in ('End', 'Cancel') else [dict(id=1, x=x, y=y, force=1)],
        ))
    elif phase == 'Start':
        page.mouse.move(x, y)
        page.mouse.down()
    elif phase == 'Move':
        page.mouse.move(x, y)
    else:
        page.mouse.up()


def timings(values):
    values = sorted(values)
    return dict(n=len(values), median=round(median(values), 2),
                p95=round(values[ceil(len(values)*.95)-1], 2), over50=sum(v > 50 for v in values))


def sample_clicks(page, hit):
    page.evaluate("""()=>{
      window.clickSamples=[];
      window.addEventListener('click',e=>{
        if(!e.isTrusted || !window.armed) return;
        const start=performance.now(), sample={name:armed,peak:0};
        const cards=[...document.querySelectorAll('.specimen')];
        window.armed=null;
        clickSamples.push(sample);
        // A queued GPU raster may stall a later callback even when the first
        // two arrive promptly. Keep observing through the following 90 ms.
        let count=0, previous=start;
        requestAnimationFrame(function observe(){
          const now=performance.now();
          sample.peak=Math.max(sample.peak,now-previous);
          previous=now;
          if(++count===2){
            sample.ms=now-start;
            sample.kept=cards.filter(card=>card.isConnected).length;
          }
          if(count>2 && now-start>=sample.ms+90) sample.done=true;
          else requestAnimationFrame(observe);
        });
      },true);
    }""")

    def timed(name, selector):
        n = page.evaluate("name=>{window.armed=name;return clickSamples.length}", name)
        hit(selector)
        page.wait_for_function('i=>clickSamples[i]?.done', arg=n)
    return timed


def summarize_clicks(page):
    rows = page.evaluate('clickSamples')
    report = {}
    for name in sorted({r['name'] for r in rows}):
        subset = [r for r in rows if r['name'] == name]
        report[name] = timings(r['ms'] for r in subset)
        # Preserve event order for pooling AB/BA samples and inspecting the
        # first visit separately, without exporting any game or profile data.
        report[name]['samplesMs'] = [round(r['ms'], 2) for r in subset]
        report[name]['peakGapMs'] = [round(r['peak'], 2) for r in subset]
        if name in ('rosterPick', 'treasuresPick', 'purchase'):
            report[name]['medianKept'] = median(r['kept'] for r in subset)
    return report


def browse(page, hit, touch):
    hit('[data-nav=campaign]')
    page.wait_for_function('a.screen==="campaign" && a.gl.battleAssetsLoaded')
    initial = page.evaluate('JSON.stringify(a.save)')
    timed = sample_clicks(page, hit)
    for screen in ('roster', 'treasures'):
        hit('[data-nav=' + screen + ']')
        page.wait_for_function('name=>a.screen===name', arg=screen)
        page.wait_for_timeout(620)
        ids = page.locator('.specimen').evaluate_all('els=>els.slice(0,4).map(e=>e.dataset.candidate)')
        for i in (1, 0, 3, 2, 0, 1):
            timed(screen+'Pick', f'[data-candidate="{ids[i]}"]')
            assert page.evaluate('a.book.id') == ids[i]
            if touch:
                timed(screen+'Back', '[data-book=back]')
        if touch:
            hit(f'[data-candidate="{ids[0]}"]')
        for _ in range(3):
            for tab in ('grow', 'detail'):
                timed(screen+'Tab', f'.book-tabs [data-book-tab={tab}]')
        if touch:
            hit('[data-book=back]')
        for status in ('已拥有', '未解锁', '', '未解锁', '') * 2:
            timed(screen+'Filter', f'.quick-picks [data-pick="{status}"]')
        for _ in range(2):
            timed(screen+'Facets', '[data-book=filters]')
            for status in ('已拥有', ''):
                timed(screen+'Facets', f'.fine-filters [data-facet=status][data-pick="{status}"]')
            timed(screen+'Facets', '[data-book=apply]')
    hit('[data-nav=campaign]')
    page.wait_for_timeout(500)
    hit('[data-plan=reserves]')
    ids = page.locator('[data-reserve]').evaluate_all('els=>els.slice(0,3).map(e=>e.dataset.reserve)')
    for i in (0, 1, 2, 2, 1, 1):
        timed('reserve', f'[data-reserve="{ids[i]}"]')
    for _ in range(4):
        timed('mode', '[data-plan=mode]')
    timed('deck', '[data-camp-tab=deck]')
    timed('scrollEditor', 'button[data-edit-scroll]')
    ids = page.locator('[data-learn]').evaluate_all('els=>els.map(e=>e.dataset.learn)')
    for i in (0, 1, 2, 5, 8, 6, 1):
        timed('scrollPick', f'[data-learn="{ids[i]}"]')
        assert page.locator('[data-learn][aria-pressed=true]').get_attribute('data-learn') == ids[i]
    for i in (2, 3, 1, 0):
        timed('scrollSlot', f'.scroll-slots [data-edit-scroll="{i}"]')
    assert page.evaluate('JSON.stringify(a.save)') == initial
    return summarize_clicks(page)


def grow(page, hit, cdp, touch):
    hit('[data-nav=roster]')
    page.wait_for_function('a.screen==="roster"')
    hit('[data-candidate=nezha]')
    hit('.book-tabs [data-book-tab=grow]')
    slider = page.locator('.level-range')
    slider.scroll_into_view_if_needed()
    page.wait_for_timeout(500)
    box = slider.bounding_box()
    y, x, length = box['y'] + box['height']/2, box['x'] + 10, box['width'] - 20
    page.evaluate("""()=>{
      const slider=document.querySelector('.level-range'), handle=slider.oninput;
      window.scrub={inputs:[],frames:[],added:0,svg:0,invalid:0};
      const counter=window.counter=new MutationObserver(records=>{
        for(const change of records) for(const el of change.addedNodes) {
          scrub.added++;
          if(el.nodeType===1)scrub.svg+=el.querySelectorAll('svg').length;
        }
      });
      counter.observe(document.querySelector('.dossier'),{childList:true,subtree:true});
      slider.oninput=e=>{
        const start=performance.now();
        handle.call(slider,e);
        scrub.inputs.push(performance.now()-start);
        const b=document.querySelector('[data-purchase]');
        if(slider.value!==b.dataset.purchase || slider.value!==document.querySelector('[data-level]').textContent ||
           b.disabled!==(Number(b.dataset.cost)>a.save.gold)) scrub.invalid++;
      };
      let previous;
      function frame(now){
        if(window.finished)return;
        if(previous) scrub.frames.push(now-previous);
        previous=now;
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }""")
    send(page, cdp, touch, 'Start', [x, y])
    for n in [*range(1, 49), *range(47, -1, -1)]:
        send(page, cdp, touch, 'Move', [x + n/48*length, y])
    send(page, cdp, touch, 'End', [x, y])
    data = page.evaluate('()=>{window.finished=true;counter.disconnect();return scrub}')
    assert len(data['inputs']) >= 24 and not data['invalid']
    report = dict(inputMs=timings(data['inputs']), frameMs=timings(data['frames']),
                  directAdditions=data['added'], descendantSVGs=data['svg'])
    hit('.growth-presets [data-step-to="3"]')
    timed = sample_clicks(page, hit)
    for level in range(3, 8):
        page.wait_for_timeout(650)
        before = page.evaluate('a.save.gold')
        cost = int(page.locator('[data-purchase]').get_attribute('data-cost'))
        timed('purchase', '[data-purchase]')
        assert page.evaluate('[a.save.roster.nezha.level,a.save.gold]') == [level, before - cost]
    return report | summarize_clicks(page)


def retention(page, hit, cdp):
    page.evaluate("window.watched=[]")

    def watch():
        page.evaluate("""()=>{for(const key of ['.collection','.catalogue','.shelf','.specimen',
            '.dossier','.growth-receipt','.campaign','.squad-field']) {
            const node=document.querySelector(key);
            if(node)watched.push([key,new WeakRef(node)]);
        }}""")

    def collect():
        for _ in range(2):
            page.wait_for_timeout(200)
            cdp.send('HeapProfiler.collectGarbage')
        counters = cdp.send('Memory.getDOMCounters')
        live = page.evaluate('watched.filter(([,ref])=>ref.deref()).map(([key])=>key)')
        return dict(nodes=counters['nodes'], listeners=counters['jsEventListeners'], retained=live)

    hit('[data-nav=campaign]')
    page.wait_for_function('a.gl.battleAssetsLoaded && a.screen==="campaign"')
    page.wait_for_timeout(600)
    visits = [collect()]
    for i in range(3):
        watch()
        hit('[data-nav=roster]')
        page.wait_for_function('a.screen==="roster"')
        page.wait_for_timeout(470)
        hit('[data-candidate=nezha]')
        hit('.book-tabs [data-book-tab=grow]')
        if i == 0:
            hit('[data-purchase]')
        watch()
        hit('[data-nav=campaign]')
        page.wait_for_timeout(2810 if i == 0 else 620)
        visits.append(collect())
    hit('[data-nav=title]')
    page.wait_for_timeout(600)
    return dict(watched=page.evaluate('watched.length'), campaign=visits, title=collect())


def edges(page, hit, cdp, touch, narrow=False):
    """Hold 1 CSS pixel inside each button's top edge, then release in place."""
    misses, unlit, moved = [], [], []
    count = 0

    def edge(key, *, optional=False):
        nonlocal count
        button = page.locator(key + ':visible').first
        if optional and not button.count():
            return False
        button.scroll_into_view_if_needed()
        if not touch:
            button.hover()
        page.wait_for_timeout(310)
        r = button.bounding_box()
        x, y = int(r['x'] + r['width']*.5), ceil(r['y']) + 1
        if not touch:
            page.mouse.move(x, y)
            page.wait_for_timeout(40)
        inside = button.evaluate("""(button,[x,y])=>{
          window.hits=0;
          window.keyHeld=button;
          button.addEventListener('click',()=>window.hits++,{capture:true,once:true});
          return document.elementFromPoint(x,y)?.closest('button')===button;
        }""", [x, y])
        assert inside, key
        send(page, cdp, touch, 'Start', [x, y])
        page.wait_for_timeout(255)
        down = page.evaluate("""()=>({pressed:keyHeld.matches(':active,.touch-pressed'),
            y:keyHeld.getBoundingClientRect().y})""")
        send(page, cdp, touch, 'End', [x, y])
        page.wait_for_timeout(290)
        actual = page.evaluate('window.hits')
        count += 1
        if not down['pressed']:
            unlit.append(key)
        if abs(down['y'] - r['y']) > .5:
            moved.append(key)
        if actual != 1:
            misses.append(key)
            if actual == 0:
                hit(key)  # Continue the original route after a baseline miss.
        page.wait_for_timeout(260)
        return True

    page.wait_for_timeout(500)
    if narrow:
        hit('[data-nav=campaign]')
        page.set_viewport_size(dict(width=390, height=844))
        page.wait_for_timeout(520)
    else:
        for key in ('previous', 'next'):
            edge(f'[data-show={key}]')
        for key in ('slots', 'settings', 'power'):
            if edge(f'[data-open-modal={key}]', optional=True):
                page.keyboard.press('Escape')
                page.wait_for_timeout(320)
        for route in ('roster', 'treasures', 'campaign'):
            edge('.title-stage [data-nav=' + route + ']')
            page.wait_for_function('v=>a.screen===v', arg=route)
            if route != 'campaign':
                hit('[data-nav=title]')
                page.wait_for_timeout(490)
        hit('[data-nav=roster]')
        page.wait_for_timeout(510)
        for key in ('[data-candidate=nezha]', '.book-tabs [data-book-tab=grow]',
                    '.checkpoints [data-step-to="10"]', '.book-tabs [data-book-tab=detail]',
                    '.stage-caption [data-book=flip]', '.court [data-nav=campaign]',
                    '[data-plan=mode]', '[data-plan=reserves]', '[data-plan=reserves]',
                    '[data-camp-tab=deck]', '[data-camp-tab=formation]', '[data-form-slot="0"]'):
            edge(key)
        hit('[data-nav=packs]')
        page.wait_for_function('a.screen==="packs"')
        page.wait_for_timeout(450)
        for key in ('treasure', 'deity'):
            edge(f'[data-pack-mode={key}]')
            edge(f'[data-select-{key}-pack]')
        hit('[data-nav=roster]')
        hit('[data-candidate=nezha]')
        hit('.book-tabs [data-book-tab=grow]')
        hit('[data-destiny=nezha]')
        page.wait_for_function('a.rite?.id==="nezha"')
        page.wait_for_timeout(450)
        for key in ('[data-form=old]', '[data-form=new]', '[data-rite-act=back]'):
            edge(key)
        hit('[data-nav=campaign]')
        page.wait_for_timeout(430)
    edge('[data-plan=mode]')
    if page.evaluate('a.settings.autoPlayCards'):
        hit('[data-plan=mode]')
    edge('.court [data-open-modal=settings]')
    edge('[data-pref-pane=war]', optional=True)
    edge('[data-pref-speed="2"]')
    edge('[data-pref-speed="1"]')
    edge('[data-pref-pane=sound]', optional=True)
    edge('button.pref-done')
    edge('[data-plan=launch]')
    page.wait_for_function('a.screen==="battle" && !!a.battleState')
    page.wait_for_timeout(900)
    if edge('[data-set-speed="2"]', optional=True):
        edge('[data-set-speed="1"]')
    else:
        edge('#cycle-speed')
    edge('#btn-war-room')
    hit('[data-close-modal]')
    page.wait_for_timeout(300)
    if edge('.battle-controls [data-open-modal=settings]', optional=True):
        hit('[data-close-modal]')
    edge('#btn-toggle-auto', optional=True)
    return dict(count=count, misses=misses, unlit=unlit, moved=moved)


def quick_drag(page, hit, cdp):
    """Test a native tap after a fast touch gesture, without a fallback click."""
    page.evaluate("""()=>{
      const start=a.startBattle.bind(a);
      a.startBattle=stage=>start(stage,2719);
      a.setAutoPlay(false);
    }""")
    hit('[data-nav=campaign]')
    hit('#btn-launch-battle')
    idle = "a.screen==='battle'&&!a.arrival.active&&!a.choreo.isBusy()&&!a.handFan.isCardInFlight()"
    page.wait_for_function(idle)
    page.wait_for_timeout(600)
    page.evaluate("""()=>{
      window.warRoomEvents=[];
      for(const type of ['pointerdown','pointerup','click']){
        document.addEventListener(type,e=>{
          if(e.target.closest('#btn-war-room'))warRoomEvents.push([type,e.isTrusted]);
        },true);
      }
    }""")
    before = page.evaluate('a.battleState.hand.map(c=>c.uid)')
    for end in ('Cancel', 'End'):
        x, y = point(page, '.hand-card.playable')
        send(page, cdp, True, 'Start', (x, y))
        for i in range(1, 7):
            send(page, cdp, True, 'Move', (x, y - 18*i))
        assert page.locator('.hand-card.cast-ready').count() == 1
        send(page, cdp, True, end, (x, y - 108))
        if end == 'Cancel':
            assert page.evaluate('a.battleState.hand.map(c=>c.uid)') == before
            assert page.evaluate('!a.handFan.isArmed() && !a.battleState.cardsPlayedThisRound')
    page.wait_for_function(idle + "&&a.battleState.cardsPlayedThisRound===1")
    hit('#btn-war-room')
    page.wait_for_timeout(250)
    data = page.evaluate("""()=>({events:warRoomEvents, modal:a.modal,
      played:a.battleState.cardsPlayedThisRound, paused:a.battleTime})""")
    assert data['modal'] == 'orders' and data['played'] == 1, data
    assert data['events'] == [[event, True] for event in ('pointerdown','pointerup','click')], data
    page.wait_for_timeout(120)
    assert page.evaluate('a.battleTime') == data['paused']
    hit('[data-close-modal]')
    return data


def gesture_checks(page, hit, cdp, touch):
    hit('[data-nav=campaign]')
    page.wait_for_function('a.screen==="campaign" && a.gl.battleAssetsLoaded')
    page.wait_for_timeout(500)
    first = '[data-form-slot="0"]'
    original = page.evaluate('a.save.formation')
    page.evaluate("""()=>{
        window.lifts=window.stamps=0;
        new MutationObserver(records=>{
          for (const r of records) for (const n of r.addedNodes)
            if(n.nodeType===1 && n.matches('.moving-card')) window.lifts++;
        }).observe(document.querySelector('#ui-layer'),{subtree:true,childList:true});
        new MutationObserver(records=>{
          for (const r of records) for (const n of r.addedNodes)
            if(n.tagName==='SPAN' && n.style.position==='fixed' && n.style.zIndex==='120') window.stamps++;
        }).observe(document.body,{childList:true});
    }""")
    report = page.evaluate("""()=>{
        const bottom=document.querySelector('.squad-content').getBoundingClientRect().bottom;
        const names=[...document.querySelectorAll('.relic-caption b,.relic-rack button>b')];
        const clipped=names.filter(n=>{
            const range=document.createRange();
            range.selectNodeContents(n);
            const text=range.getBoundingClientRect(), box=n.getBoundingClientRect();
            return !text.width || range.getClientRects().length>2 || text.bottom>bottom ||
                text.top<box.top-1 || text.bottom>box.bottom+1 ||
                text.left<box.left-1 || text.right>box.right+1;
        });
        return {relicCount:names.length,
                clippedRelics:clipped.map(n=>n.textContent),
                relicClearance:Math.round(bottom-Math.max(...names.map(n=>n.getBoundingClientRect().bottom)))};
    }""")
    assert report['relicCount'] > 0 and report['relicClearance'] >= 0, report
    assert not report['clippedRelics'], report

    def move(start, end):
        send(page, cdp, touch, 'Start', start)
        for step in range(1, 12):
            send(page, cdp, touch, 'Move', [round(a+(b-a)*step/11) for a, b in zip(start, end)])
        page.wait_for_timeout(160)

    hit('.training-plan summary')
    hit('[data-plan=mode]')
    page.wait_for_timeout(280)
    assert page.locator('.training-plan[open]').count() == 1
    board = page.locator('.squad-content')
    if touch and board.evaluate('e=>e.scrollHeight>e.clientHeight+1'):
        x, y = point(page, first+' .hero-name b')
        bottom = [x, max(10, y-105)]
        move([x, y], bottom)
        send(page, cdp, touch, 'End', bottom)
        page.wait_for_timeout(460)
        report['panPx'] = board.evaluate('e=>e.scrollTop')
        assert report['panPx'] > 0 and page.evaluate('lifts') == 0
    hit('.training-plan summary')
    board.evaluate('e=>e.scrollTop=0')
    page.wait_for_timeout(280)
    for action in ('cancel', 'escape', 'resize', 'leave', 'swap'):
        target = point(page, '[data-form-slot="1"] .commander')
        if action == 'cancel':
            x, y = point(page, first+' .commander')
            target = [x+18, y]
            page.evaluate('window.stamps=0')
        move(point(page, first+' .commander'), target)
        assert page.locator('.moving-card').count() == 1
        if action == 'cancel':
            # Compare pixel copies only in this correctness run. No readback
            # is used in the game or timed paths. Small tiles can stay static.
            report['portraitCopies'] = page.evaluate("""()=>{
              const live=[...a.gl.gallery.visible].filter(p=>p.ctx && p.canvas.isConnected);
              const ghost=live.find(p=>p.canvas.closest('.moving-card'));
              if(!ghost)return 0;
              const copies=live.filter(p=>p.artId===ghost.artId);
              const images=new Set(copies.map(p=>p.canvas.toDataURL()));
              if(images.size!==1 || copies.some(p=>p.duplicate))throw Error('Invalid portrait copy chain');
              return copies.length;
            }""")
            if page.viewport_size['width'] in (390, 1440):
                assert report['portraitCopies'] >= 2, report
        elif action == 'escape':
            page.keyboard.press('Escape')
        elif action == 'resize':
            size = page.viewport_size
            page.set_viewport_size(dict(width=size['height'], height=size['width']))
            page.wait_for_timeout(360)
        elif action == 'leave':
            page.locator('.court [data-nav=roster]').focus()
            page.keyboard.press('Enter')
            page.wait_for_function('a.screen==="roster"')
        send(page, cdp, touch, 'End', target)
        page.wait_for_timeout(390)
        assert page.locator('.moving-card,.moving,.aimed,.touch-pressed').count() == 0
        if action == 'cancel':
            assert page.evaluate('stamps===0 && a.screen==="campaign"')
        elif action == 'resize':
            page.set_viewport_size(size)
        elif action == 'leave':
            hit('[data-nav=campaign]')
        elif action == 'swap':
            assert page.evaluate('a.save.formation') == original[:2][::-1] + original[2:]
            hit('[data-plan=undo]')
        page.wait_for_timeout(400)
        assert page.evaluate('a.save.formation') == original
        report[action] = True
    return report


def pending(page, hit, cdp, touch):
    """A second real pointer is live after a swipe. A stale rite cannot open."""
    held = []
    page.route('**/assets/ui/ascension.png', lambda route: held.append(route))
    initial = page.evaluate('JSON.stringify(a.save)')
    page.wait_for_timeout(620)
    x, y = point(page, '#showpiece-slot')
    first = page.evaluate('a.titleShowcaseIdx')
    page.evaluate("""()=>{
        window.swipeTimes=[];
        for(const key of ['pointerup','pointerdown']) window.addEventListener(
          key,e=>{if(e.isPrimary) swipeTimes.push(e.timeStamp)},true);
    }""")
    send(page, cdp, touch, 'Start', [x+38, y])
    for i in range(1, 8):
        send(page, cdp, touch, 'Move', [x+38-i*11, y])
        page.wait_for_timeout(25)
    page.wait_for_timeout(180)
    send(page, cdp, touch, 'End', [x-39, y])
    page.wait_for_timeout(60)
    assert page.evaluate('a.titleShowcaseIdx') != first and page.evaluate('a.screen') == 'title'
    (page.touchscreen.tap if touch else page.mouse.click)(x, y)
    page.wait_for_function("a.screen==='roster'||a.screen==='treasures'")
    gap = page.evaluate('swipeTimes[2]-swipeTimes[1]')
    assert 0 < gap < 350, gap
    hit('[data-nav=roster]')
    hit('[data-candidate=nezha]')
    hit('.book-tabs [data-book-tab=grow]')
    hit('[data-destiny=nezha]')
    assert held and page.evaluate('!a.ascensionMod && !a.rite')
    if touch:
        hit('[data-book=back]')
    shelf = page.viewport_size['width'] == 844
    if not shelf:
        hit('[data-candidate=zhu_bajie]')
    for route in held:
        route.continue_()
    page.wait_for_function('!!a.ascensionMod')
    assert page.evaluate('!a.rite && a.screen==="roster"')
    if shelf:
        hit('[data-candidate=zhu_bajie]')
    hit('[data-destiny=zhu_bajie]')
    assert page.evaluate('a.rite?.id') == 'zhu_bajie' and page.evaluate('JSON.stringify(a.save)') == initial
    # Delay the first collection visit on a separate page load. The visible
    # slot stays valid until the transition, including when the user backs out.
    page.unroute('**/assets/ui/ascension.png')
    held.clear()
    page.route('**/collection-*.js', lambda route: held.append(route))
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function(READY)
    page.evaluate('window.a=__MYTHBORNE__;true')
    hit('[data-nav=campaign]')
    page.wait_for_function('a.screen==="campaign" && a.gl.battleAssetsLoaded')
    initial = page.evaluate('JSON.stringify(a.save)')
    hit('[data-camp-tab=deck]')
    hit('button[data-edit-scroll]')
    hit('[data-learn]')
    state = '()=>[a.campaign.scrollSlot,a.campaign.scrollChoice]'
    old = page.evaluate(state)
    hit('[data-details]')
    page.wait_for_timeout(90)
    assert held and old == page.evaluate(state)
    hit('[data-plan=close-scroll]')
    for route in held:
        route.continue_()
    page.wait_for_function('!!a.book')
    assert page.evaluate('a.screen==="campaign" && a.campaign.scrollSlot===-1')
    assert page.evaluate('JSON.stringify(a.save)') == initial
    return dict(nextPressMs=round(gap, 1), staleAfter='shelf' if shelf else 'switch', correctRite=True,
                staleBookIgnored=True)


def quotes(page, hit, touch):
    """Round-trip the level control with real keys, then double-tap a purchase."""
    initial = page.evaluate('JSON.stringify(a.save)')
    report = {}
    for screen, card in (('treasures', 'fantian_yin'), ('roster', 'nezha')):
        hit('[data-nav='+screen+']')
        page.wait_for_function('v=>a.screen===v', arg=screen)
        page.wait_for_timeout(400)
        hit('[data-candidate='+card+']')
        hit('.book-tabs [data-book-tab=grow]')
        slider = page.locator('.level-range')
        low, high = slider.evaluate('el=>[+el.min,+el.max]')
        slider.focus()
        page.keyboard.press('Home')
        levels = {}
        for level in [*range(low, high+1), *range(high-1, low-1, -1)]:
            if levels:
                page.keyboard.press('ArrowLeft' if level in levels else 'ArrowRight')
            row = page.evaluate(r"""()=>{
              const root=document.querySelector('.dossier'), buy=root.querySelector('[data-purchase]');
              return [+root.querySelector('.level-range').value, +root.querySelector('[data-level]').textContent,
                +buy.dataset.purchase, +buy.dataset.cost, buy.disabled,
                [...root.querySelectorAll('.estimate,.growth-details,.training button,[data-purchase]')].map(e=>
                  [e.textContent.replace(/\s+/g,' ').trim(),e.disabled,e.ariaPressed,e.getAttribute('aria-label')])];
            }""")
            assert row[:3] == [level]*3 and row[4] == (row[3] > 1800)
            previous = levels.setdefault(level, row)
            assert previous == row
        digest = hashlib.sha256(json.dumps(levels, sort_keys=True).encode()).hexdigest()
        report[card] = dict(steps=2*len(levels)-1, sha256=digest)
    assert page.evaluate('JSON.stringify(a.save)') == initial
    button = page.locator('[data-purchase]')
    price = int(button.get_attribute('data-cost'))
    button.scroll_into_view_if_needed()
    page.wait_for_timeout(300)
    xy = point(page, '[data-purchase]')
    page.evaluate("""()=>{
        window.clickTimes=[];
        window.addEventListener('click',e=>clickTimes.push(e.timeStamp),true);
    }""")
    for _ in range(2):
        (page.touchscreen.tap if touch else page.mouse.click)(*xy)
    page.wait_for_timeout(560)
    first, second = page.evaluate('clickTimes')
    report['clickGapMs'] = round(second-first, 1)
    assert second-first <= 320, report
    assert page.evaluate('[a.save.gold,a.save.roster.nezha.level]') == [1800-price, 3]
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function(READY)
    assert page.evaluate('[__MYTHBORNE__.save.gold,__MYTHBORNE__.save.roster.nezha.level]') == [1800-price, 3]
    report['spentOnce'] = price
    return report


def rankings(page, hit, touch):
    # Compare the two visible ratings and their order to the published table.
    # The endgame file is left alone. Three heroes still need awakening in it.
    # The current appendix is ordered by the independent battle experiment.
    # Compare the UI against the separate official rank column.
    lines = Path('docs/final-combat.txt').read_text(encoding='utf8').splitlines()
    start = next(i for i, line in enumerate(lines) if line.split()[:2] == ['实排', '正排'])
    header = lines[start].split()
    rank_col, name_col, value_col = (header.index(k) for k in ('正排', '神将', '战力'))
    expected = []
    for line in lines[start+1:]:
        if not line.strip():
            break
        cells = line.split()
        expected.append((int(cells[rank_col]), cells[name_col], int(cells[value_col].replace(',', ''))))
    expected.sort()
    assert [r[0] for r in expected] == list(range(1, 33))
    assert len({r[1] for r in expected}) == 32
    save = json.loads(ENDGAME.read_bytes())
    awakened = [key for key, hero in save['roster'].items() if not hero.get('awakened')]
    for key in awakened:
        save['roster'][key]['awakened'] = True
    import_rehearsal(page, hit, dict(name='peak.json', mimeType='application/json',
                                      buffer=json.dumps(save, ensure_ascii=False).encode('utf8')))
    hit('[data-nav=roster]')
    page.locator('[data-filter=order]').select_option('战力')
    page.wait_for_function("document.querySelectorAll('.specimen.enlightened').length===32")
    rows = page.locator('.specimen').evaluate_all("""els=>els.map(el=>[
        el.dataset.candidate, el.querySelector(':scope > b').textContent,
        el.querySelector('.rating').textContent, el.getAttribute('aria-label')
    ])""")
    assert len(rows) == len({r[0] for r in rows}) == len(expected)
    for rank, (key, name, rating, label) in enumerate(rows, 1):
        value = int(''.join(x for x in rating if x.isdecimal()))
        assert (rank, name, value) == expected[rank-1], (rank, name, value, expected[rank-1])
        assert name in label and str(value) in label.replace(',', ''), label
        hit(f'[data-candidate="{key}"]')
        assert page.evaluate('a.book.id') == key
        title = page.locator('.entry-title:visible').first
        assert title.locator('h2').inner_text() == name
        detail = title.locator('[data-power]').inner_text()
        assert int(detail.replace(',', '')) == value, (key, detail, value)
        if touch:
            hit('[data-book=back]')
    return dict(awakenedInFixture=awakened, verified=expected)


def scenarios(args, builds):
    for width in args.widths:
        for suite in args.suites:
            passes = args.passes if suite in ('browse', 'grow') else 1
            for repeat in range(passes):
                for name, tree in (reversed(builds) if repeat % 2 else builds):
                    # Regression guards cover interactions missing from the release.
                    if suite == 'quickDrag' and width >= 960:
                        continue
                    if name == 'base' and suite in ('gestures', 'pending', 'quickDrag'):
                        continue
                    yield name, tree, width, suite, repeat+1
                    if suite == 'edges' and width >= 960:
                        yield name, tree, width, 'narrowMouse', repeat+1


def run_suite(suite, page, hit, cdp, touch, candidate):
    if suite == 'rankings':
        return rankings(page, hit, touch)
    if suite == 'browse':
        return browse(page, hit, touch)
    if suite == 'grow':
        return grow(page, hit, cdp, touch)
    if suite == 'retention':
        data = retention(page, hit, cdp)
        if candidate:
            assert not data['title']['retained'] and not data['campaign'][-1]['retained'], data
        return data
    if suite in ('edges', 'narrowMouse'):
        data = edges(page, hit, cdp, touch, narrow=suite == 'narrowMouse')
        if candidate:
            assert not (data['misses'] or data['moved'] or data['unlit']), data
        return data
    if suite == 'quotes':
        return quotes(page, hit, touch)
    if suite == 'pending':
        return pending(page, hit, cdp, touch)
    if suite == 'quickDrag':
        return quick_drag(page, hit, cdp)
    return gesture_checks(page, hit, cdp, touch)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--candidate', type=Path, required=True)
    parser.add_argument('--base', type=Path)
    parser.add_argument('--out', type=Path, required=True)
    parser.add_argument('--widths', type=int, nargs='+', choices=tuple(HEIGHT), default=[390, 844, 1440])
    suites = ('browse', 'grow', 'retention', 'edges', 'quotes', 'gestures', 'pending', 'rankings', 'quickDrag')
    parser.add_argument('--suites', nargs='+', choices=suites, default=suites)
    parser.add_argument('--passes', type=int, default=1, help='Alternate build order for browse and grow')
    parser.add_argument('--calm', action='store_true', help='Emulate system reduced motion')
    args = parser.parse_args()
    builds = [('candidate', args.candidate)]
    if args.base:
        builds.insert(0, ('base', args.base))
    if args.passes < 1 or not all((tree/'index.html').is_file() for _, tree in builds):
        parser.error('Provide built Vite directories and at least one pass')
    if args.out.suffix != '.json' or args.out.exists():
        parser.error('Provide a new .json report path')
    args.out.parent.mkdir(parents=True, exist_ok=True)
    report = dict(quality='high', systemReducedMotion=args.calm, builds={}, results=[],
                  clickMetric='trusted click capture to second rAF callback in ms',
                  peakMetric='largest callback gap from click to 90 ms past second callback, including first wait',
                  frameMetric='rAF intervals while scrubbing in ms, nearest-rank p95')
    def write_report(complete):
        data = json.dumps(dict(report, complete=complete), ensure_ascii=False, allow_nan=False,
                          indent=2 if complete else None)
        args.out.write_text(data+'\n', encoding='utf8')

    quote_reference = {}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome', args=['--enable-webgl', '--ignore-gpu-blocklist'])
        report['chrome'] = browser.version
        try:
            for name, tree, width, suite, run in scenarios(args, builds):
                touch = width < 960
                cpu = 4 if touch and suite in ('browse', 'grow') else 1
                size = [390, 844] if suite == 'narrowMouse' else [width, HEIGHT[width]]
                print(name, size, suite, run, flush=True)
                with play(browser, tree, width, cpu=cpu, imported=suite == 'browse',
                          calm=args.calm) as (page, hit, cdp, info):
                    dpr = info.pop('dpr')
                    previous_build = report['builds'].setdefault(name, info)
                    assert previous_build == info
                    data = run_suite(suite, page, hit, cdp, touch, name == 'candidate')
                    if suite == 'quotes':
                        for key in ('nezha', 'fantian_yin'):
                            expected = quote_reference.setdefault((width, key), data[key])
                            assert expected == data[key], (width, key, expected, data[key])
                # Only checkpoint after the context manager has checked the
                # console, network, renderer errors and selected quality.
                report['results'].append(dict(name=name, size=size, dpr=dpr,
                                              cpu=cpu, suite=suite, run=run, data=data))
                write_report(False)
        finally:
            browser.close()
    write_report(True)


if __name__ == '__main__':
    main()
