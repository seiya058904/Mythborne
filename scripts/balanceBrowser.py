from pathlib import Path
from playwright.sync_api import sync_playwright
import json
out=Path('output/playwright/balance')
out.mkdir(parents=True,exist_ok=True)
errors=[]
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader'])
 for name in ['full','fresh']:
  c=b.new_context(viewport={'width':1440,'height':900})
  page=c.new_page()
  page.set_default_timeout(18000)
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
  init="localStorage.setItem('mythborne_settings_v1',JSON.stringify({battleSpeed:3,muted:true,skipUltCutscene:true,autoPlayCards:true,reducedMotion:true,quality:'low'}));"
  if name=='full':init+="if(!localStorage.getItem('mythborne_save_v1_slot_0'))localStorage.setItem('mythborne_save_v1_slot_0',"+json.dumps(Path('output/balance/rehearsal.json').read_text('utf8'))+");"
  page.add_init_script(init)
  def tap(sel):
   page.locator(sel).first.click()
   page.wait_for_timeout(330)
  def snap(k):
   page.screenshot(path=str(out/(name+k+'.png')))
  try:
   page.goto('http://127.0.0.1:4173/')
   tap('[data-nav=campaign]')
   if name=='full':
    tap('#btn-auto-form')
    tap('[data-rec-mode=meta_top]')
    page.get_by_role('button',name='三锋破阵').first.click()
    page.wait_for_timeout(500)
    snap('-recommend')
    tap('[data-plan=adopt]')
    assert page.evaluate("JSON.parse(localStorage.getItem('mythborne_save_v1_slot_0')).formation")==['laojun','pangu','hongjun','yuanshi','tongtian','luohou']
   snap('-formation')
   print(name,page.locator('body').inner_text()[:150],flush=True)
   tap('#btn-launch-battle')
   page.locator('.settlement').wait_for(timeout=45000)
   page.wait_for_timeout(500)
   snap('-battle')
   print(page.locator('.settlement').inner_text()[:180],errors,flush=True)
   page.reload()
   page.locator('[data-nav=campaign]').first.wait_for()
   saved=page.evaluate("JSON.parse(localStorage.getItem('mythborne_save_v1_slot_0'))")
   assert saved['totalBattles']==1 and saved['totalWins']==1
   if name=='fresh':
    assert 'sun_wukong' in saved['roster'] and '1-1' in saved['clearedStages']
   else:
    assert saved['formation']==['laojun','pangu','hongjun','yuanshi','tongtian','luohou']
   print('persisted',saved['totalBattles'],flush=True)
  except Exception as err:
   print(str(err)[:550],page.locator('body').inner_text()[:340],errors,flush=True)
   snap('-error')
   raise
  c.close()
 b.close()

assert not errors
