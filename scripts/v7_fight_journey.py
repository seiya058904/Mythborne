"""Replay battle interruptions using only UI controls in clean Chrome profiles."""
import argparse
import json
import socket
import traceback
from pathlib import Path
from playwright.sync_api import sync_playwright


OBSERVE = """()=>{
  const a=window.__MYTHBORNE__, log=window.journey={focus:[],steps:[],grazes:[]};
  for(const name of ['visibilitychange','freeze','resume','focus','blur']){
    (['focus','blur'].includes(name)?window:document).addEventListener(name,()=>{
      log.focus.push([name,document.visibilityState,Date.now(),a.battleTime]);
    });
  }
  log.game=a;
  log.now=()=>{
    const q=a.choreo,b=a.battleState,d=document.querySelector('.battle-hand-dock');
    return {screen:a.screen,modal:a.modal,activeDialogs:document.querySelectorAll('dialog[open]').length,
      visible:document.visibilityState,focused:document.hasFocus(),time:a.battleTime,round:b?.round,
      stage:a.battleStage?.id,phase:b?.phase,played:b?.cardsPlayedThisRound,
      speed:a.settings.battleSpeed,auto:a.battleAutoPlay,skip:a.settings.skipUltCutscene,
      busy:q?.isBusy(),queue:q?.queue?.length,pose:q?.actingUid,banner:q?.activeBanner?.title,
      covered:document.querySelectorAll('.plate-crossed,.band-crossed,.name-crossed').length,
      reduced:a.settings.reducedMotion,
      brief:q?.brief?.strong,frame:!!a.fx?.actionFrame,rebound:!!a.fx?.rebound,
      flight:a.handFan?.isCardInFlight(),snap:!!a.presentationSnap,
      dock:d?.inert,executing:d?.classList.contains('arena-executing'),
      ended:a.battleResult?.winner,claims:a.save.claimedRewards.length,
      claimedHere:a.save.claimedRewards.filter(t=>t===a.battleToken).length,
      result:document.querySelectorAll('.settlement').length,cleared:a.save.clearedStages.length};
  };
  let last='';
  function tick(){
    const q=a.choreo,b=a.battleState;
    const event=[a.screen,a.modal,b?.round,b?.phase,q?.isBusy(),q?.actingUid,q?.activeBanner?.title,
      !!a.fx?.actionFrame,!!a.battleResult,a.settings.battleSpeed,a.settings.skipUltCutscene,
      a.handFan?.isCardInFlight(),a.save.claimedRewards.length,
      [...document.querySelectorAll('.plate-crossed,.band-crossed,.name-crossed')].map(e=>
        e.dataset.uid+':'+['plate','band','name'].filter(k=>e.classList.contains(k+'-crossed')).join('+')).join(',')];
    const key=event.join('|');
    if(last!==key)log.steps.push([Date.now(),Math.round(a.battleTime),...event]);
    for(const el of document.querySelectorAll('.name-crossed:not(.plate-crossed)')){
      const opacity=q=>Number(getComputedStyle(el.querySelector(q)).opacity);
      log.grazes.push([Math.round(a.battleTime),el.dataset.uid,opacity('.bu-legend b'),opacity('.bu-plate'),
        a.settings.reducedMotion]);
    }
    last=key;
    requestAnimationFrame(tick);
  }
  tick();
}"""


def journey(browser, origin, out, width, height, mode):
    touch=width<640
    out.mkdir(parents=True,exist_ok=False)
    context=browser.contexts[0]
    other=context.new_page()
    page=context.new_page()
    # Keep the page loaded while other contributors save changes to the dev
    # server. Only Vite's local hot-reload connection is muted in this tab.
    page.route_web_socket(lambda url:url.startswith(origin.rstrip('/').replace('http:', 'ws:')+'/?token='),lambda ws:None)
    client=context.new_cdp_session(page)
    client.send('Emulation.setDeviceMetricsOverride',dict(width=width,height=height,deviceScaleFactor=1,mobile=touch))
    if touch:client.send('Emulation.setTouchEmulationEnabled',dict(enabled=True,maxTouchPoints=1))
    page.bring_to_front()
    page.set_default_timeout(12000)
    report=dict(size=[width,height],actions=[],shots=[],issues=[],errors=[],pauses=[],hidden=[],wins=[])
    page.on('pageerror',lambda ex:report['errors'].append(str(ex)))
    page.on('response',lambda r:report['errors'].append([r.status,r.url]) if r.status>=400 else None)

    def now():
        return page.evaluate('journey.now()')

    def shoot(name):
        page.mouse.move(1,1)
        item=dict(file=f'{len(report["shots"])+1:02}-{name}.jpg',state=now())
        report['shots'].append(item)
        page.screenshot(path=out/item['file'],quality=92)
        print(width,item['file'],item['state'].get('modal'),item['state'].get('round'),flush=True)

    def expect(expr, message):
        if not expr:
            report['issues'].append([message,now()])
            shoot('issue')

    def wait(expr,ms=6500):
        page.wait_for_function('()=>{const a=journey.game,s=journey.now();return '+expr+'}',timeout=ms)

    def first(q):
        return page.locator(q+':visible').first

    def tap(x,y):
        client.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[dict(x=x,y=y)]))
        client.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))

    def click(q,delay=55):
        e=first(q)
        if touch:
            e.scroll_into_view_if_needed()
            box=e.bounding_box()
            tap(box['x']+box['width']/2,box['y']+box['height']/2)
        else:e.click()
        report['actions'].append(q)
        if delay:page.wait_for_timeout(delay)

    def press(key):
        page.keyboard.press(key)
        report['actions'].append(key)

    def close():
        click('dialog[open] footer [data-close-modal]')
        wait('s.modal==="none"&&!s.activeDialogs')

    def idle():
        wait('!a.arrival.active&&!s.flight&&!s.busy&&!s.ended&&s.phase==="player_planning"',13000)
        page.wait_for_timeout(290)
        s=now()
        expect(not any(s.get(k) for k in ['snap','frame','rebound','dock','busy','flight','executing','pose','covered']), 'stale action after idle')

    def pause(q,kind,label=None):
        click(q,0)
        wait(f's.modal==="{kind}"&&s.activeDialogs===1')
        before=now()
        page.wait_for_timeout(255)
        after=now()
        report['pauses'].append([kind,before,after])
        expect(all(before.get(k)==after.get(k) for k in ('time','queue','pose','played','claims','round','phase','busy')),'modal advanced battle')
        if label:shoot(label)

    def speed(n):
        state=now()
        if state.get('ended') or state['speed']==n:return
        if first('#cycle-speed').is_visible():
            for _ in range(3):
                if now().get('ended'):return
                if now()['speed']==n:break
                click('#cycle-speed',25)
        else:click(f'[data-set-speed="{n}"]',25)
        expect(now()['speed']==n,'speed control out of sync')

    def tab_out(label):
        before=now()
        other.bring_to_front()
        other.wait_for_timeout(200)
        hidden=now()
        other.wait_for_timeout(620)
        later=now()
        page.bring_to_front()
        page.wait_for_timeout(140)
        after=now()
        report['hidden'].append([label,before,hidden,later,after,page.evaluate('journey.focus.slice(-7)')])
        expect(hidden['visible']=='hidden' and after['visible']=='visible','tab never went into background')
        expect(hidden['time']==later['time'],'battle advanced while hidden')
        if before['modal']!='none':expect(before['time']==after['time'],'paused timer changed in background')
        shoot(label)

    def skip():
        if touch:
            speed(3)
        else:
            point=page.evaluate("""()=>{
              for(let x=10;x<innerWidth;x+=40)for(let y=100;y<innerHeight-150;y+=32){
                const el=document.elementFromPoint(x,y);
                if(el&&!el.closest('button,input,label,select,dialog,a,[tabindex]'))return [x,y];
              }
            }""")
            if point:page.mouse.click(*point)
            press('Space')
        wait('!s.busy',4200)
        page.wait_for_timeout(210)
        if touch and not now().get('ended'):speed(1)

    def double_settings():
        q='.skirmish [data-open-modal=settings]'
        b=first(q).bounding_box()
        x,y=b['x']+b['width']/2,b['y']+b['height']/2
        if touch:
            tap(x,y)
            tap(x,y)
        else:page.mouse.dblclick(x,y,delay=40)
        page.wait_for_timeout(275)
        report['actions'].append('double settings')
        s=now()
        expect(s['activeDialogs']<=1 and s['modal'] in ('none','settings'),'stacked dialogs')
        if s['modal']=='settings':close()
        else:expect(not s['activeDialogs'],'orphaned dialog')

    def preview():
        # Pick a real hit-test point. The overlaid corner of a fanned card may
        # be owned by an adjacent card on mobile.
        b=page.evaluate("""()=>{
          const cards=[...document.querySelectorAll('.hand-card')];
          for(const e of cards.sort((a,b)=>Number(b.matches('.cat-deity.playable'))-Number(a.matches('.cat-deity.playable')))){
            const r=e.getBoundingClientRect();
            for(const t of [.55,.34,.7]){
              const x=r.x+r.width*.5,y=r.y+r.height*t;
              if(document.elementFromPoint(x,y)?.closest('.hand-card')===e)return [x,y];
            }
          }
        }""")
        if b:
            (tap if touch else page.mouse.click)(*b)
            report['actions'].append('preview')
            page.wait_for_timeout(280)
            expect(first('[data-card-order=play]').is_visible(),'tap missed hand preview')
            shoot('hand-detail')
        else:expect(False,'no reachable card in hand')

    def results(name,start):
        wait('!!s.ended&&s.result===1',30000)
        page.wait_for_timeout(490)
        settled=now()
        shoot(name)
        delta=1 if settled['ended']=='player' else 0
        expect(settled['claims']==start+delta and settled['claimedHere']==delta,'duplicate or missing claim')
        expect(not any(settled.get(k) for k in ['busy','frame','rebound','pose','flight','covered']),'motion left on result')
        page.wait_for_timeout(460)
        expect(settled['claims']==now()['claims'] and now()['result']==1,'result changed twice')
        report['wins'].append(settled)

    try:
        page.goto(origin,wait_until='domcontentloaded')
        page.wait_for_function("window.__MYTHBORNE__?.gl.isReady()&&!document.querySelector('#opening')?.open",timeout=30000)
        first('[data-open-modal=settings]').wait_for(timeout=24000)
        page.evaluate(OBSERVE)
        start=now()['claims']
        click('[data-open-modal=settings]')
        if first('#set-auto').is_checked():click('#set-auto')
        close()
        click('[data-nav=campaign]')
        click('#btn-launch-battle')
        wait('s.phase==="player_planning"',22000)
        idle()
        shoot('fresh')
        if mode=='strong':
            if not first('.hand-card.cat-deity.playable').is_visible():
                click('#btn-execute-arena',0)
                wait('s.busy')
                skip()
                idle()
            preview()
            click('[data-card-order=play]',0)
            pause('.skirmish [data-open-modal=settings]','settings')
            close()
            idle()
            click('#btn-execute-arena',0)
            wait('s.brief',16000)
            shoot('cut')
            pause('#btn-war-room','orders','orders-over-cut')
            tab_out('background-paused')
            close()
            tab_out('background-cut')
            wait('s.brief&&s.frame&&!s.banner',5600)
            shoot('strike')
            expect(not now()['covered'],'crossing masks leaked into strong strike')
            pause('.skirmish [data-open-modal=settings]','settings')
            click('[data-pref-speed="2"]')
            close()
            skip()
            if now().get('ended'):results('end',start)
            else:
                idle()
                shoot('restored')
            return not report['issues'] and not report['errors']
        if mode=='overlap':
            click('#btn-execute-arena',0)
            wait('document.querySelectorAll(".plate-crossed").length>=2')
            shoot('crossing')
            wait('!document.querySelector(".plate-crossed.player")')
            shoot('past-allies')
            wait('document.querySelectorAll(".plate-crossed.player").length>=2')
            shoot('return')
            wait('s.covered===0')
            wait('!s.pose?.includes("yang_jian")')
            shoot('back')
            pause('.skirmish [data-open-modal=settings]','settings')
            if first('[data-pref-pane=picture]').is_visible():click('[data-pref-pane=picture]')
            click('#set-reduced')
            close()
            skip()
            idle()
            shoot('after-reduced')
            click('#btn-execute-arena',0)
            wait('s.busy&&!!s.pose')
            page.wait_for_timeout(400)
            shoot('reduced')
            expect(now()['reduced'],'reduced motion setting lost')
            skip()
            if now().get('ended'):results('end',start)
            else:idle()
            return not report['issues'] and not report['errors']
        pause('#battle-units-layer button','inspect','direct-unit')
        pause('dialog [data-view-orders]','orders','orders')
        pause('dialog [data-view-unit]','inspect')
        close()
        preview()
        pause('#btn-open-draw-pile','piles')
        click('.pile summary')
        shoot('pile')
        close()
        expect(not first('[data-card-order=play]').is_visible(),'card preview survived modal')
        for _ in range(3):double_settings()
        speed(2)
        speed(1)
        click('#btn-execute-arena',0)
        wait('s.busy&&!!s.pose')
        pause('#btn-war-room','orders','paused-action')
        pause('[data-view-unit]','inspect')
        tab_out('restore-paused')
        close()
        wait('s.busy&&!!s.pose')
        tab_out('restore-moving')
        pause('.skirmish [data-open-modal=settings]','settings','settings-mid')
        click('#set-skip-ult')
        click('[data-pref-speed="2"]')
        close()
        expect(now()['speed']==2 and now()['skip'],'live settings not applied')
        skip()
        if not now().get('ended'):
            idle()
            shoot('after-skip')
            pause('.skirmish [data-open-modal=settings]','settings')
            click('#set-skip-ult')
            click('[data-pref-speed="1"]')
            close()
            preview()
            if first('[data-card-order=play]').is_enabled():
                count=now()['played']
                click('[data-card-order=play]',0)
                pause('.skirmish [data-open-modal=settings]','settings')
                close()
                idle()
                expect(now()['played']==count+1,'wrong card count after flight interrupt')
            click('#btn-execute-arena',0)
            wait('s.busy&&!!s.pose')
            speed(2)
            speed(1)
            if not now().get('ended') and now()['busy']:
                pause('#btn-war-room','orders')
                close()
                skip()
        if not now().get('ended'):
            idle()
            speed(3)
            click('#btn-toggle-auto')
        results('first-result',start)
        click('#btn-retry-battle')
        wait('s.phase==="player_planning"&&!s.ended||s.claims>='+str(start+2))
        speed(3)
        if not now().get('ended') and not now()['auto']:click('#btn-toggle-auto')
        results('retry-result',report['wins'][0]['claims'])
        click('[data-result-tab=formation]')
        wait('s.screen==="campaign"')
        expect(not now()['result'] and not now()['activeDialogs'],'orphaned battle UI')
    except Exception as exc:
        report['errors'].append(str(exc))
        traceback.print_exc(limit=3)
        try:shoot('failure')
        except Exception:pass
    finally:
        try:report.update(page.evaluate('({focus:window.journey?.focus,trace:window.journey?.steps,grazes:window.journey?.grazes})'))
        finally:
            (out/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8')
            page.close()
            other.close()
        print(width,'issues',len(report['issues']),'errors',len(report['errors']),flush=True)
    return not report['issues'] and not report['errors']


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('out',type=Path)
    parser.add_argument('--url',default='http://127.0.0.1:5177/')
    parser.add_argument('--sizes',default='1440x810,390x844')
    parser.add_argument('--mode',choices=['journey','overlap','strong'],default='journey')
    args=parser.parse_args()
    if not args.url.startswith('http://127.0.0.1:'):parser.error('Local development origin only')
    with sync_playwright() as pw:
        outcomes=[]
        for size in args.sizes.split(','):
            # Playwright's default focus emulation forces every tab to remain
            # visible. Attach without it to a fresh temporary Chrome profile.
            with socket.socket() as sock:
                sock.bind(('127.0.0.1',0))
                port=sock.getsockname()[1]
            raw=pw.chromium.launch(channel='chrome',args=['--enable-webgl','--ignore-gpu-blocklist',
                '--remote-debugging-address=127.0.0.1',f'--remote-debugging-port={port}'])
            try:
                browser=pw.chromium.connect_over_cdp(f'http://127.0.0.1:{port}',no_defaults=True)
                outcomes.append(journey(browser,args.url,args.out/size,*map(int,size.split('x')),args.mode))
                browser.close()
            finally:raw.close()
    raise SystemExit(0 if all(outcomes) else 1)
