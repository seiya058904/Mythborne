"""Inspect actual hover transitions or the first ultimate in an isolated build."""
import io, json, sys, math
from pathlib import Path
from PIL import Image
from v71_trials import local_web, sync_playwright, EXTRA, PROBE

web, tag, mode = sys.argv[1:4]
out = Path('output/playwright/v72') / tag
out.mkdir(parents=True, exist_ok=True)

def hover(p):
    p.wait_for_timeout(700)
    cards=p.locator('.on-stage .squad-field button.fighter')
    assert cards.count()==6
    rows=[]
    for i in range(6):
        card=cards.nth(i)
        card.scroll_into_view_if_needed()
        rect=card.bounding_box()
        x,y,w=math.floor(rect['x']),math.floor(rect['y']),math.ceil(rect['width'])
        if i==0: p.screenshot(path=out/'formation.png')
        p.evaluate("""()=>{window.motion=[]; document.onmouseover=ev=>{
          const node=ev.target.closest('.fighter');
          if(node&&node!==window.inspectCard){
            window.inspectCard=node;
            getComputedStyle(node).transform;
            motion=node.getAnimations({subtree:true}).filter(a=>a instanceof CSSTransition);
            for(const a of motion){a.pause(); a.currentTime=0}
          }
        }}""")
        card.hover(force=True)
        if i==1:
            p.evaluate('()=>motion.forEach(a=>a.currentTime=188)')
            p.screenshot(path=out/'pangu-hover.png')
        steps=range(0,441,16)
        strip=Image.new('RGB',(w,30*len(steps)))
        info=card.evaluate("""n=>[n.innerText,n.getBoundingClientRect(),[...n.querySelectorAll('.war-portrait,.fief,.artwork,canvas')].map(a=>[a.className,a.getBoundingClientRect(),getComputedStyle(a).backgroundPosition]),motion.map(a=>a.transitionProperty)]""")
        rows.append(info)
        for j,t in enumerate(steps):
            p.evaluate('t=>motion.forEach(a=>a.currentTime=t)',t)
            strip.paste(Image.open(io.BytesIO(p.screenshot(clip=dict(x=x,y=y-9,width=w,height=30)))),(0,j*30))
        strip.save(out/f'hover-{i}.png')
        print(i,info[0],info[-1],flush=True)
        p.mouse.move(0,0)
    (out/'hover.json').write_text(json.dumps(rows,ensure_ascii=False),encoding='utf8')

def edges(p):
    p.wait_for_timeout(400)
    cards=p.locator('.on-stage .squad-field button.fighter')
    assert cards.count()==6
    rows=[]
    for card in cards.all():
        card.scroll_into_view_if_needed()
        rect=card.bounding_box()
        x,y=rect['x']+rect['width']/2,rect['y']+rect['height']-1
        card.evaluate("""e=>{
          window.edges=[]
          for(const type of ['pointerenter','pointerleave','transitioncancel'])
            e.addEventListener(type,ev=>edges.push([type,ev.propertyName,performance.now()]));
        }""")
        p.mouse.move(x,y)
        for _ in range(17):
            p.wait_for_timeout(20)
            p.mouse.move(x+.2,y)
        rows.append([card.inner_text().splitlines()[0],p.evaluate('edges'),card.bounding_box()['y']-rect['y']])
        p.mouse.move(0,0)
        p.wait_for_timeout(250)
    (out/'edges.json').write_text(json.dumps(rows,ensure_ascii=False),encoding='utf8')
    print([len(a) for _,a,_ in rows])
    if 'check' in sys.argv:
        assert all(len(a)==1 and dy==0 for _,a,dy in rows)

def trace(p,session):
    p.wait_for_function('a.gl.battleAssetsLoaded && a.battleMod && a.settlementMod')
    p.evaluate('a.settings.battleSpeed=2; a.battleAutoPlay=true')
    p.evaluate(PROBE,dict(stress=True,profile=False))
    p.evaluate(EXTRA)
    if 'methods' in sys.argv:p.evaluate("""()=>{
      results.cost={};
      for(const [obj,tag] of [[a,'app'],[a.gl,'gl'],[a.presentation,'text'],[a.choreo,'action'],[a.sound,'sound']]){
        if(!obj)continue;
        for(const k of Object.getOwnPropertyNames(Object.getPrototypeOf(obj))){
          if(k==='constructor'||k==='loop'||typeof obj[k]!=='function')continue;
          const f=obj[k];obj[k]=function(...args){
            const t=performance.now(),v=f.apply(this,args),dt=performance.now()-t;
            if(dt>=3)(results.cost[tag+'.'+k]??=[]).push([t,dt]);return v
          }
        }
      }
    }""")
    events=[]
    session.on('Tracing.dataCollected',lambda e:events.extend(e['value']))
    completed=[]
    session.on('Tracing.tracingComplete',lambda e:completed.append(e))
    session.send('Tracing.start',dict(categories='devtools.timeline,blink.user_timing,cc,gpu,v8,disabled-by-default-v8.cpu_profiler'))
    p.evaluate("performance.mark('v72-start');results.anchor=performance.getEntriesByName('v72-start')[0].startTime")
    p.locator('#btn-launch-battle').first.click()
    p.wait_for_function('results.phases.length>1',timeout=30000)
    session.send('Tracing.end')
    for _ in range(160):
        if completed:break
        p.wait_for_timeout(100)
    assert completed
    data=p.evaluate('results')
    mark=next(e for e in events if e['name']=='v72-start')
    data['tasks']=sorted([[round((e['ts']-mark['ts'])/1000+data['anchor'],2),round(e['dur']/1000,2),e['name'],e['tid']] for e in events if e.get('dur',0)>3000 and e['ph']=='X'])
    (out/'trace.json').write_text(json.dumps(data),encoding='utf8')
    print(data['phases'],sorted(data['frames'],key=lambda x:-x[1])[:6])
    print(sorted([(round(dt,1),k,round(t)) for k,a in data.get('cost',{}).items() for t,dt in a],reverse=True)[:23])

with local_web(Path(web).resolve()) as url, sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',args=['--enable-webgl','--ignore-gpu-blocklist'])
    mobile=mode=='trace'
    p=browser.new_page(viewport=dict(width=390,height=844) if mobile else dict(width=1440,height=810),
                       has_touch=mobile,is_mobile=mobile,device_scale_factor=2 if mobile else 1,locale='zh-CN')
    session=p.context.new_cdp_session(p)
    if mobile:session.send('Emulation.setCPUThrottlingRate',dict(rate=4))
    p.goto(url,wait_until='domcontentloaded')
    p.wait_for_function('window.__MYTHBORNE__?.gl.isReady()&&!document.querySelector("#opening").open')
    p.evaluate('window.a=__MYTHBORNE__;true')
    def click(sel):p.locator(sel+':visible').first.click()
    click('[data-open-modal=settings]')
    click('[data-manage]')
    assert '空白存档' in p.locator('.profile').nth(1).inner_text()
    with p.expect_file_chooser() as chooser:click('[data-import="1"]')
    chooser.value.set_files('docs/Mythborne-V5-Endgame.json')
    click('[data-accept]')
    p.wait_for_function('a.save.slotIndex===1')
    click('[data-nav=campaign]')
    p.wait_for_selector('#btn-launch-battle')
    if mobile:trace(p,session)
    elif mode=='edges':edges(p)
    else:hover(p)
    browser.close()
