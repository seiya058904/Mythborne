"""Exercise a missing layer, coalesced retries and bounded realm retention in Chrome."""
import json,sys
from pathlib import Path
from v3_film import local_web, sync_playwright

scenes=['east_sea','flame_mountain','heaven_gate','sword_array','primordial_chaos']
with local_web(Path(sys.argv[1]).resolve()) as url, sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',args=['--enable-webgl','--ignore-gpu-blocklist'])
    page=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=2)
    errors=[]
    requests=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda req:requests.append(req.url.split('/')[-1]))
    page.add_init_script("""localStorage.setItem('mythborne_settings_v1',JSON.stringify({quality:'low',reducedMotion:true}));
      if(navigator.connection)Object.defineProperty(navigator.connection,'saveData',{get:()=>true});""")
    page.goto(url,wait_until='domcontentloaded')
    page.wait_for_function('window.__MYTHBORNE__?.gl?.isReady()&&!document.querySelector("#opening").open')
    page.evaluate('window.a=__MYTHBORNE__;window.g=a.gl;true')
    initial=[f for f in requests if any(f.startswith(s+'_') for s in scenes)]
    assert not initial,initial
    page.locator('[data-nav=campaign]:visible').first.tap()
    page.wait_for_function("a.screen==='campaign'&&g.hasRealm('east_sea')")
    page.wait_for_function("g.paintedRealm==='east_sea'")
    page.screenshot(path=Path(sys.argv[2]).with_suffix('.png'))
    fail='**/flame_mountain_mid.png'
    page.route(fail,lambda route:route.abort())
    failed=page.evaluate("""async()=>{try{await g.prepareRealm('flame_mountain')}catch{
      return !g.hasRealm('flame_mountain')&&g.paintedRealm==='east_sea'&&g.hasRealm(g.paintedRealm)
    }}""")
    assert failed
    page.unroute(fail)
    result=page.evaluate("""async scenes=>{
      const snapshots=[];
      for(const id of scenes){
        const ready=g.prepareRealm(id);
        if(ready!==g.prepareRealm(id))throw Error('Duplicate decode');
        await ready;
        if(!g.hasRealm(id)||!g.hasRealm(g.paintedRealm))throw Error('Missing layer');
        snapshots.push([...g.realms]);
      }
      return {snapshots,quality:g.getPerfSnapshot().qualityTier,gl:g.gl.getError()}
    }""",scenes[1:]+scenes[:0:-1]+scenes[:1])
    assert result['quality']=='low' and not errors and result['gl']==0 and max(map(len,result['snapshots']))<=2
    assert requests.count('flame_mountain_mid.png')==requests.count('flame_mountain_far.png')+1
    page.route('**/heaven_gate_fg.png',lambda route:route.abort())
    result['abandoned']=page.evaluate("""async()=>{
      try{await g.prepareRealm('heaven_gate')}catch{
        await g.prepareRealm('sword_array')
        return ![...g.sources.keys()].some(k=>k.startsWith('scene_heaven_gate_')) &&
          g.hasRealm('sword_array') && g.hasRealm('east_sea') && g.realms.size===2
      }
      return false
    }""")
    assert result['abandoned'] and not errors
    result.update(failedAndRetried=failed,initial=initial,errors=errors)
    Path(sys.argv[2]).write_text(json.dumps(result,indent=2),encoding='utf8')
    print(result)
    browser.close()
