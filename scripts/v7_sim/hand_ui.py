from pathlib import Path
from playwright.sync_api import sync_playwright
import json
import re
import sys

# Run with an unused report tag and the port of the local Vite server.
# Each viewport gets a fresh context. Only the battle seed is fixed.
# Add "drag" to audit the full fan, armed hand and drag-release hitboxes.
tag,port=sys.argv[1:3]
drag_test=sys.argv[3:]==['drag']
assert re.fullmatch(r'[a-z0-9_-]+',tag) and port.isdigit()
origin=f'http://127.0.0.1:{port}'
out=Path('output/v7/hand-'+tag)
out.mkdir(exist_ok=False,parents=True)
def tap(q):
 el=p.locator(q+':visible').first
 if w<1000:el.tap(timeout=5500)
 else:el.click(timeout=5500)
 p.wait_for_timeout(95)
def photo(key,wait=240):
 p.wait_for_timeout(wait)
 p.screenshot(path=str(out/f'{w}-{key}.jpg'),quality=93)
def clear():
 p.wait_for_function("a.battleState?.phase==='player_planning'&& !a.choreo.isBusy()&&!a.handFan.isCardInFlight() &&!document.querySelector('#btn-execute-arena')?.disabled",timeout=24000)
 p.wait_for_timeout(385)
def card(id):
 uid=p.evaluate("id=>a.battleState.hand.find(c=>c.sourceId===id)?.uid",id)
 assert uid,(id,p.evaluate("a.battleState.hand.map(c=>c.sourceId)"))
 tap(f'[data-card-uid="{uid}"]')
def budget():
 return p.evaluate("()=>({budget:a.battleState.cardsPlayedThisRound,remaining:a.battleState.hand.map(c=>c.sourceId),spirit:a.battleState.spirit,round:a.battleState.round})")
def drag_cast():
 box=p.locator('.hand-card').nth(2).bounding_box()
 x,y=box['x']+box['width']*.5,box['y']+box['height']*.52
 def drag(stage,x,y):
  if w>=1000:
   if stage=='Start':p.mouse.move(x,y);p.mouse.down()
   elif stage=='End':p.mouse.up()
   else:p.mouse.move(x,y,steps=4)
  else:
   cdp.send('Input.dispatchTouchEvent',{'type':'touch'+stage,'touchPoints':[] if stage=='End' else [{'x':x,'y':y}]})
 cdp=c.new_cdp_session(p)
 drag('Start',x,y)
 drag('Move',x,y-30);p.wait_for_timeout(120)
 drag('Move',x+3,y-max(100,h*.18));photo('drag',330)
 assert p.locator('.cast-ready').count()==1
 drag('End',x+3,y-max(100,h*.18));clear()
 photo('played')
 assert budget()['budget']==1 and 'yang_jian' not in budget()['remaining']
def check(tag):
 data=p.evaluate("""()=>{const all=[...document.querySelectorAll('.hand-card')];const cards=all.map(el=>{const r=el.querySelector('.hc-paint').getBoundingClientRect();const n=el.querySelector('.hc-name');return [Math.round(r.left),Math.round(r.right),Math.round(r.bottom),n.innerText,n.scrollWidth-n.clientWidth,el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))]});return {cards,edge:document.body.scrollWidth-innerWidth,cover:cards.some((c,i)=>c[0]<-1||c[1]>innerWidth+1||c[2]>innerHeight||i&&c[0]<cards[i-1][1]||!c[5]),footer:document.querySelector('#btn-open-exhaust-pile').innerText}}""")
 print(w,tag,data,flush=True);reports[f'{w}-{tag}']=data
 assert not data['cover'] and data['edge']==0 and len(data['cards'])==4 and all(c[4]==0 for c in data['cards'])
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader'])
 reports={}
 errors=[]
 for w,h in [(390,844),(320,568),(1440,810),(844,390),(768,1024)]:
  c=b.new_context(viewport={'width':w,'height':h},has_touch=w<1000,device_scale_factor=1,is_mobile=w<1000,locale='zh-CN')
  p=c.new_page()
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.route_web_socket(f'ws://127.0.0.1:{port}/**',lambda ws:None)
  try:
   p.goto(origin,wait_until='domcontentloaded')
   p.wait_for_function("window.__MYTHBORNE__?.gl?.isReady() && !document.querySelector('#opening')?.open",timeout=30000)
   p.evaluate("()=>{window.a=window.__MYTHBORNE__;const start=a.startBattle.bind(a);a.startBattle=stage=>start(stage,5)}")
   tap('[data-open-modal=settings]')
   tap('[data-pref-speed="3"]')
   if p.locator('#set-auto').is_checked():tap('#set-auto')
   tap('[data-close-modal]')
   tap('[data-nav=campaign]')
   tap('#btn-launch-battle')
   if w>=1000:p.mouse.move(1,1)
   p.wait_for_selector('.hand-card',timeout=20000);clear()
   photo('full',520)
   check('first')
   assert len(budget()['remaining'])==4
   if drag_test:
    for id in ['fantian_yin','guard_dinghai','art_spirit_breath','yang_jian']:
     card(id);photo('armed-'+id,370)
     check(id)
     overflow=p.locator('.preview-copy').evaluate('el=>el.scrollHeight-el.clientHeight')
     reports[f'{w}-{id}']['textOverflow']=overflow
     assert not overflow,(w,id,overflow)
     tap('[data-card-order=cancel]');p.wait_for_timeout(270)
    drag_cast()
    print(w,'drag verified',flush=True)
    continue
   if w not in [768,844]:
    card('fantian_yin')
    photo('detail',400)
    tap('[data-card-order=tuck]')
    clear();assert p.evaluate('a.battleState.tuckUsedThisRound')
    for id in ['art_spirit_breath','yang_jian','nezha']:
     card(id)
     assert not p.locator('[data-card-order=tuck]').count()
     tap('[data-card-order=play]')
     clear()
    now=budget()
    print(w,now,flush=True)
    assert now['budget']==3 and now['spirit']>0
    photo('limit')
    card('baize')
    assert p.locator('[data-card-order=play]').is_disabled()
    photo('fourth')
    tap('[data-card-order=cancel]')
   else:
    card('guard_dinghai')
    tap('[data-card-order=play]')
    clear()
    now=budget()
    assert now['budget']==1
    tap('#btn-execute-arena')
    clear()
    assert budget()['round']==2 and budget()['budget']==0 and budget()['remaining'][:3]==now['remaining'] and len(budget()['remaining'])==4
    photo('refill')
    check('refill')
   tap('#btn-open-exhaust-pile');photo('piles')
   tap('[data-close-modal]')
   tap('#btn-toggle-auto')
   p.wait_for_selector('.settlement',timeout=35000)
   print(w,'auto settled',flush=True)
  except Exception as ex:
   print(w,'ERROR',repr(ex)[:350],flush=True); photo('error');errors.append(str(ex))
  finally:c.close()
 b.close()
 (out/'hitboxes.json').write_text(json.dumps(reports,ensure_ascii=False,indent=2),encoding='utf8')
 assert not errors,errors
