#!/usr/bin/env python3
"""Interactive hand capture on a disposable public game build.

Four cards are dealt on entry. --full-hand reaches seven by playing no cards
in the opening round. --dense injects eight only as an out-of-rules UI stress
fixture. The eight plays allowed to the auto-player are a separate limit.
"""
import argparse
import base64
import json
from v3_choreography import ROOT, source_browser

READY="window.__MYTHBORNE__?.gl?.isReady() && !document.querySelector('#opening')?.open"
SIZES=[(1600,900),(1280,720),(393,852),(844,390),(320,568),(667,375)]
EDGE_SIZES=[(1920,1080),(1024,768),(960,640),(844,1180),(768,1024),(710,540),(710,385),
            (630,385),(568,320),(540,760),(430,931),(374,812),(360,640),(280,653)]
DEST=ROOT/'output/v3/films'


def fixture_page(browser,url,width,height,errors,seed=2719,auto=False,touch=False,film=None,pause=False):
    page=browser.new_page(viewport={'width':width,'height':height},device_scale_factor=1,
                          has_touch=touch,locale='zh-CN')
    page.on('console',lambda m:errors.append(m.text[:240]) if m.type=='error' else None)
    page.on('pageerror',lambda e:errors.append(str(e)))
    settings=json.dumps({'autoPlayCards':auto,'battleSpeed':1})
    page.add_init_script(f"localStorage.setItem('mythborne_settings_v1',{json.dumps(settings)})")
    page.goto(url,wait_until='domcontentloaded')
    page.wait_for_function(READY)
    page.evaluate("""seed=>{
      window.game=window.__MYTHBORNE__;
      const start=game.startBattle.bind(game);
      game.startBattle=stage=>start(stage,seed);
    }""",seed)
    page.locator('[data-nav=campaign]').first.click()
    if film is not None:
        start_contact_sheet(page,film)
    if pause:
        # Click the real pause control while at least one card is half turned.
        page.evaluate("""()=>{const check=()=>{
          const el=document.querySelector('.hc-back');
          if(el && el.getAnimations().some(a=>a.currentTime>110 && a.currentTime<320)){
            document.querySelector('#btn-war-room').click(); return;
          }
          requestAnimationFrame(check);
        };check()}""")
    page.locator('#btn-launch-battle').click()
    page.mouse.move(0,0)
    page.wait_for_function("document.querySelectorAll('.hand-card').length>0")
    if not pause:page.wait_for_timeout(1000)
    return page


def reach_hand_limit(page):
    assert page.evaluate('game.battleState.round===1 && game.battleState.hand.length===4 && !game.battleAutoPlay')
    page.locator('#btn-execute-arena').click()
    page.wait_for_function("game.battleState.round===2 && document.querySelectorAll('.hand-card').length===7 && !game.choreo.isBusy()",timeout=32000)
    assert page.evaluate("game.battleState.totalCardsPlayed===0 && game.battleState.hand.length===7")
    page.wait_for_timeout(860)


def start_contact_sheet(page,film):
    """Only the isolated game tab. Step through sampled JPEGs for visual QA, never a master."""
    session=page.context.new_cdp_session(page)
    def receive(frame):
        session.send('Page.screencastFrameAck',{'sessionId':frame['sessionId']})
        if len(film)<222:
            film.append((round(frame['metadata']['timestamp']*1000),frame['data']))
    session.on('Page.screencastFrame',receive)
    session.send('Page.startScreencast',{'format':'jpeg','quality':90,'maxWidth':1280,'maxHeight':860,'everyNthFrame':1})
    def close_capture():
        session.remove_listener('Page.screencastFrame',receive)
        session.send('Page.stopScreencast')
        session.detach()
    page.stop_sheet=close_capture


def export_contact_sheet(film,out,key):
    folder=out/key
    folder.mkdir()
    frames=[]
    for i,(t,data) in enumerate(film):
        name=f'{i:03d}-{t-film[0][0]}.jpg'
        (folder/name).write_bytes(base64.b64decode(data))
        frames.append([name,t-film[0][0]])
    if not frames:
        raise RuntimeError('Missing game tab captures')
    (folder/'index.html').write_text("""<meta charset=utf-8><title>Hand motion inspection</title>
      <style>body{background:#061319;color:#f0d49a;font:18px sans-serif;text-align:center}
      img{max-width:96vw;max-height:88vh}input{width:70vw}</style><img><p><input type=range min=0 value=0><span></span>
      <script>const f="""+json.dumps(frames)+""", slider=document.querySelector('input');
      slider.max=f.length-1;let timer;
      function go(i,run){
        clearTimeout(timer);slider.value=i;document.querySelector('img').src=f[i][0];
        document.querySelector('span').textContent=' '+f[i][1]+' ms';
        if(run&&i<f.length-1)timer=setTimeout(()=>go(i+1,true),(f[i+1][1]-f[i][1])*4)
      }
      slider.oninput=e=>go(+slider.value,false);document.querySelector('img').onclick=()=>go(0,true);
      go(0,true)</script>""",'utf-8')
    return {'count':len(frames),'end_ms':frames[-1][1]}


def checks(page,out,prefix='hand',extended=False):
    rows=[]
    for w,h in SIZES+(EDGE_SIZES if extended else []):
        page.set_viewport_size({'width':w,'height':h})
        page.wait_for_timeout(520)
        suffix=str(w) if (w,h) in SIZES else f'{w}x{h}'
        page.screenshot(path=out/f'{prefix}-{suffix}.png')
        metrics=page.evaluate("""()=>[...document.querySelectorAll('.hand-card')].map(el=>{
          const box=el.querySelector('.hc-paint').getBoundingClientRect();
          const c=el.querySelector('.hc-cost').getBoundingClientRect();
          const missed=[];
          const behind=(x,y)=>document.elementFromPoint(x,y)?.closest('.hand-card')!==el;
          for(const label of el.querySelectorAll('.hc-name,.hc-owner,.hc-foot>span')){
            if(!label.clientHeight || !label.textContent)continue;
            const r=document.createRange();
            for(const text of label.childNodes) for(let i=0;i<text.length;i++){
              r.setStart(text,i);r.setEnd(text,i+1);
              const b=r.getBoundingClientRect();
              if([.26,.5,.74].some(t=>behind(b.left+t*b.width,b.top+.5*b.height)))
                missed.push(label.className+':'+text.data[i]);
            }
          }
          return {uid:el.dataset.cardUid,title:el.getAttribute('aria-label'),w:box.width,h:box.height,x:box.x,y:box.y,
          missed,
          costInBounds:c.x>0&&c.right<innerWidth&&c.bottom<innerHeight,fullyInBounds:box.bottom<=innerHeight+1,
          front:document.elementFromPoint(c.x+c.width/2,c.y+c.height/2)?.closest('.hand-card')===el};
        })""")
        rows.append({'size':[w,h],'cards':metrics})
        print(w,h,len(metrics),sum(c['front'] for c in metrics),[c['missed'] for c in metrics if c['missed']],flush=True)
        assert metrics and all(c['front'] and c['costInBounds'] and c['fullyInBounds'] and not c['missed'] for c in metrics)
    return rows


def point(page,index):
    return page.locator('.hand-card').nth(index).evaluate("""el=>{
      const rect=el.querySelector('.hc-cost').getBoundingClientRect();
      return [Math.round(rect.x+rect.width/2), Math.round(rect.y+rect.height/2)]}""")


def inspect_desktop(page,out):
    page.set_viewport_size({'width':1280,'height':720})
    page.wait_for_timeout(440)
    x,y=point(page,1)
    page.mouse.move(x,y)
    page.wait_for_selector('.card-preview-callout')
    assert page.evaluate("""async()=>{
      const c=game.battleState.hand[1], preview=document.querySelector('.card-preview-callout').innerText;
      if(c.category==='treasure')return preview.includes((await import('/src/data/treasures.ts')).TREASURES[c.sourceId].name);
      if(c.category==='deity')return preview.includes((await import('/src/data/deities.ts')).DEITIES[c.sourceId].name);
      return preview.includes(c.name);
    }""")
    page.wait_for_timeout(310)
    page.screenshot(path=out/'desktop-hover.png')
    page.mouse.click(x,y)
    page.wait_for_selector('.card-preview-callout.armed')
    page.screenshot(path=out/'desktop-armed.png')
    page.keyboard.press('Escape')
    assert page.locator('.card-preview-callout.armed').count()==0
    page.mouse.move(0,0)
    keycard=page.locator('.hand-card.playable').first
    keycard.focus()
    page.keyboard.press('Enter')
    assert keycard.get_attribute('aria-pressed')=='true'
    page.keyboard.press('Enter')
    page.wait_for_function("game.handFan.isCardInFlight()",timeout=1400)
    page.locator('#btn-war-room').click()
    page.wait_for_function("game.modal==='orders'")
    page.wait_for_timeout(80)
    freeze="()=>[game.battleTime,game.battleState.totalCardsPlayed,document.querySelector('.cf-flight-card')?.style.transform]"
    before=page.evaluate(freeze)
    page.wait_for_timeout(520)
    after=page.evaluate(freeze)
    assert before==after and after[1]==0 and after[2], [before,after]
    page.keyboard.press('Escape')
    page.wait_for_function("game.battleState.totalCardsPlayed===1 && !game.handFan.isCardInFlight()",timeout=2600)
    page.wait_for_timeout(500)
    assert page.locator('.cf-flight-card,.cf-phantom,.cf-exhaust-husk').count()==0
    assert page.evaluate('game.battleState.totalCardsPlayed')==1
    return {'modalPre':before,'modalPost':after,'resumePlays':1}


def inspect_deal_pause(page,out):
    page.wait_for_function("game.modal==='orders'",timeout=2000)
    page.wait_for_timeout(170)
    sample="""()=>({time:game.battleTime, backs:[...document.querySelectorAll('.hc-back')].map(el=>({
      alpha:getComputedStyle(el).opacity,state:el.getAnimations()[0]?.playState,ms:el.getAnimations()[0]?.currentTime,
      card:getComputedStyle(el.parentElement).transform
    }))})"""
    before=page.evaluate(sample)
    page.wait_for_timeout(680)
    after=page.evaluate(sample)
    assert before==after and len(after['backs'])>=1 and all(r['state']=='paused' for r in before['backs']),[before,after]
    page.screenshot(path=out/'paused-deal.png')
    page.keyboard.press('Escape')
    page.wait_for_function("game.modal==='none' && !document.querySelector('.hc-back,.hc-polish')",timeout=1800)
    assert page.evaluate("game.battleState.totalCardsPlayed===0 && game.battleState.hand.length===4")
    return before


def check_flight_clock(page):
    """Drive only the effect's own clock at four cadences. This is a callback
    count regression, not a browser FPS or presentation measurement."""
    page.set_viewport_size({'width':1280,'height':720})
    page.wait_for_timeout(560)
    return page.evaluate("""async()=>{
      const {launchCardFlight}=await import('/src/ui/cardFlight.ts');
      const card=game.battleState.hand[0],fromRect=game.handFan.getCardRect(card.uid),toPoint={x:955,y:252};
      const runs=[];
      for(const [speedMult,reducedMotion] of [[1,false],[2,false],[1,true]]) for(const hz of [30,60,144,320]){
        let step=0,arrivals=0;
        const path=[];
        await launchCardFlight({card,fromRect,toPoint,speedMult,reducedMotion,clock:()=>step++*1000/hz,
          onArrive:()=>arrivals++,onProgress:(x,y,vx,vy,p)=>{
            if(p>.14&&p<.90)path.push([x,y,vx,vy,p]);
          }});
        if(arrivals!==1||path.length===0||path.some((p,i)=>p.some(v=>!Number.isFinite(v))||
          (i&&p[4]<path[i-1][4])) || document.querySelector('.cf-flight-card,.cf-phantom'))throw Error('Bad arrival');
        const ref=runs.find(r=>r.speedMult===speedMult&&r.reducedMotion===reducedMotion);
        if(ref&&(path.length!==ref.path.length||path.some((p,i)=>p[4]!==ref.path[i][4])))
          throw Error('Trail cadence varies with refresh rate');
        if(Math.hypot(path.at(-1)[0]-toPoint.x,path.at(-1)[1]-toPoint.y)>.01)throw Error('Trail missed contact');
        runs.push({hz,speedMult,reducedMotion,count:path.length,arrivals,path});
      }
      return runs;
    }""")


def inspect_touch(page,out):
    page.evaluate("""()=>{
      const s=game.battleState;
      s.hand[0].desc+='灵力、阵眼、法相、专属牌的长描述测试。'.repeat(32)+'文本终点';
      game.syncBattleHud();
    }""")
    page.touchscreen.tap(*point(page,0))
    page.wait_for_selector('.card-preview-callout.armed')
    scrolled=page.locator('.preview-copy').evaluate("""el=>{
      el.scrollTop=el.scrollHeight;return [el.scrollHeight,el.clientHeight,el.scrollTop,el.textContent.includes('文本终点')]}""")
    assert scrolled[2]>0 and scrolled[3],scrolled
    w=page.viewport_size['width']
    page.screenshot(path=out/f'touch-long-{w}.png')
    page.locator('[data-card-order=cancel]').click()
    assert page.locator('.card-preview-callout.armed').count()==0
    page.wait_for_timeout(300)
    page.touchscreen.tap(*point(page,0))
    tuck=[]
    start_contact_sheet(page,tuck)
    page.locator('[data-card-order=tuck]').click()
    page.wait_for_function('game.battleState.tuckUsedThisRound')
    page.wait_for_timeout(660)
    page.stop_sheet()
    tuck_sheet=export_contact_sheet(tuck,out,'tuck-'+str(w))
    session=page.context.new_cdp_session(page)
    def touch(kind,x=0,y=0):
        points=[{'id':1,'x':x,'y':y}] if kind in ['touchMove','touchStart'] else []
        session.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':points})
    x,y=point(page,0)
    step=page.evaluate('game.handFan.step')
    i=page.evaluate("[...document.querySelectorAll('.hand-card')].findIndex((el,i)=>i>0&&el.classList.contains('playable'))")
    assert i>0
    target=page.locator('.hand-card').nth(i).get_attribute('data-card-uid')
    end=round(x+i*step)
    touch('touchStart',x,y)
    for j in range(1,i*3+1):
        touch('touchMove',round(x+step*j/3),y)
    touch('touchEnd')
    page.wait_for_selector('.card-preview-callout.armed')
    assert page.locator('.click-armed').get_attribute('data-card-uid')==target
    page.screenshot(path=out/f'touch-swept-{w}.png')
    page.locator('[data-card-order=cancel]').click()
    page.wait_for_timeout(300)
    touch('touchStart',x,y)
    touch('touchMove',x,y-120)
    touch('touchCancel')
    assert not page.evaluate('game.handFan.isArmed() || game.handFan.isCardInFlight()')
    page.wait_for_timeout(280)
    film=[]
    start_contact_sheet(page,film)
    touch('touchStart',x,y)
    touch('touchMove',end,y)
    touch('touchMove',end,y-106)
    page.wait_for_selector('.cast-ready')
    page.screenshot(path=out/f'touch-ready-{w}.png')
    touch('touchEnd')
    page.wait_for_function("game.battleState.totalCardsPlayed===1 && !game.handFan.isCardInFlight()",timeout=3200)
    page.wait_for_timeout(420)
    page.stop_sheet()
    assert not page.evaluate("uid=>game.battleState.hand.some(c=>c.uid===uid)",target)
    assert page.evaluate('game.battleState.totalCardsPlayed')==1
    return {'target':target,'scrolled':scrolled,'plays':1,'tuck':tuck_sheet,'sheet':export_contact_sheet(film,out,'drag-'+str(w))}


if __name__ == '__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('--name',required=True)
    cli.add_argument('--seed',type=int,default=2719)
    cli.add_argument('--interactive',action='store_true')
    cli.add_argument('--cadence',action='store_true',help='Check launch callbacks with synthetic clock steps from 30 to 320 Hz')
    cli.add_argument('--edges',action='store_true',help='Probe 14 additional aspect ratios and card text boundaries')
    limits=cli.add_mutually_exclusive_group()
    limits.add_argument('--dense',action='store_true',help='Eight-card over-cap layout stress, not a legal hand')
    limits.add_argument('--full-hand',action='store_true',help='End round one without playing to reach the legal seven-card cap')
    args=cli.parse_args()
    if not args.name.replace('-','').isalnum():
        raise ValueError('Invalid output folder')
    out=DEST/args.name
    out.mkdir(parents=True,exist_ok=False)
    errors=[]
    results={'manual':('over-cap-8-synthetic' if args.dense else 'legal-7-round-2' if args.full_hand else 'legal-4-round-1'),
             'seed':args.seed,'legalHandLimit':7}
    with source_browser() as (browser,url):
        page=fixture_page(browser,url,*SIZES[0],errors,seed=args.seed)
        if args.dense:
            page.evaluate("""()=>{
              const s=game.battleState;
              s.hand.push(...s.drawPile.splice(0,8-s.hand.length));game.syncBattleHud();
            }""")
        elif args.full_hand:
            reach_hand_limit(page)
        results['sizes']=checks(page,out,extended=args.edges)
        if args.cadence:
            results['clock']=check_flight_clock(page)
            print('clock',[(r['speedMult'],r['reducedMotion'],r['hz'],r['count']) for r in results['clock']],flush=True)
        assert all(len(row['cards'])==(8 if args.dense else 7 if args.full_hand else 4) for row in results['sizes'])
        if args.interactive:
            page.set_default_timeout(3400)
            results['desktop']=inspect_desktop(page,out)
            print('desktop ok',flush=True)
        page.close()
        if args.interactive:
            page=fixture_page(browser,url,1280,720,errors,seed=args.seed,pause=True)
            results['dealSuspension']=inspect_deal_pause(page,out)
            page.close()
            for w,h in [(393,852),(844,390)]:
                page=fixture_page(browser,url,w,h,errors,seed=args.seed,touch=True)
                if args.full_hand:
                    reach_hand_limit(page)
                page.set_default_timeout(3400)
                results['touch'+str(w)]=inspect_touch(page,out)
                print('touch',w,'ok',flush=True)
                page.close()
            film=[]
            page=fixture_page(browser,url,1280,720,errors,seed=args.seed,auto=True,film=film)
            page.wait_for_function('game.battleState.totalCardsPlayed>0',timeout=4500)
            page.wait_for_timeout(560)
            page.stop_sheet()
            results['auto']=export_contact_sheet(film,out,'auto')
            results['auto']['openingHand']=4
            page.close()
    (out/'hand.json').write_text(json.dumps({**results,'errors':errors},ensure_ascii=False,indent=1),'utf-8')
    if errors:
        raise RuntimeError(errors)
