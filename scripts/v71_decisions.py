"""Use real buttons to compare playable previews with saves, power and undo."""
import json
import sys
from pathlib import Path
from v3_film import local_web, sync_playwright

READ = """()=>{const s=__MYTHBORNE__.save;
 return [s.formation,s.equippedTreasures,s.deckScrolls]}"""
CHECK = """()=>{const m=document.querySelector('.rec-panel'), f=m.querySelector('.rec-footer'),
 r=f.getBoundingClientRect(), sc=m.parentElement, cut=[];
 for(const n of m.querySelectorAll('.rec-modes button,.hero-name,.rec-footer button,.rec-status,.rec-scope,summary,.power-compare')){
   if(n.clientWidth && n.scrollWidth>n.clientWidth+3)cut.push([n.className,n.textContent.slice(0,36),n.clientWidth,n.scrollWidth])
 }
 if(sc.scrollWidth>sc.clientWidth+3) cut.push(['panel',sc.scrollWidth,sc.clientWidth]);
 const cards=[...m.querySelectorAll('.fighter')].map(e=>e.getBoundingClientRect());
 return {cut,visible:cards.filter(c=>c.bottom<=r.top+1&&c.top>=sc.getBoundingClientRect().top-1).length,
  footer:r.bottom<=innerHeight+1&&r.top>=0,buttons:[...document.querySelectorAll('.campaign button')].filter(e=>{
     const c=e.getBoundingClientRect();return c.width&&c.top>=0&&c.bottom<innerHeight&&c.left>=0&&c.right<=innerWidth&&!e.disabled&&document.elementFromPoint(c.x+c.width/2,c.y+c.height/2)?.closest('button')===e
  }).length};
}"""

def walk(browser,origin,dest,w,h):
    touch=w<960
    p=browser.new_page(viewport=dict(width=w,height=h),device_scale_factor=1,is_mobile=touch,has_touch=touch,locale='zh-CN')
    p.set_default_timeout(10000)
    errors=[]
    rows={}
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(origin,wait_until='domcontentloaded')
    def ready():
        p.wait_for_function('window.__MYTHBORNE__?.gl.isReady()&&!document.querySelector("#opening").open')
    def click(selector):
        btn=p.locator(selector+':visible').first
        (btn.tap if touch else btn.click)()
    def snap(key):
        p.wait_for_timeout(240)
        p.screenshot(path=dest/f'{w}-{key}.jpg',quality=92)
        if p.locator('.rec-panel').count():
            rows[key]=p.evaluate(CHECK)
            print(w,key,rows[key],flush=True)
    ready()
    before=p.evaluate(READ)
    click('[data-open-modal=power]')
    snap('power')
    if not p.locator('.tactics-account[open]').count():click('.tactics-account summary')
    assert p.locator('.power-deck>div:visible').count()==sum(bool(x) for a in before for x in a)
    click('[data-arrange]')
    click('#btn-auto-form')
    snap('owned')
    for mode in ['stage_counter','meta_top']:click('[data-rec-mode='+mode+']')
    click('[data-rec-idx="9"]')
    click('[data-rec-idx="0"]')
    click('[data-rec-view=ideal]')
    assert not p.locator('[data-plan=adopt]').count()
    snap('ideal')
    click('[data-rec-view=playable]')
    snap('filled')
    assert not p.locator('.rec-scope[hidden]').count()
    click('[data-rec-scope=formation_only]')
    click('.rec-fold summary')
    snap('gear')
    assert p.evaluate(READ)==before
    click('[data-plan=adopt]')
    changed=p.evaluate(READ)
    assert changed[0]!=before[0] and changed[1:]==before[1:]
    click('[data-plan=undo]')
    assert p.evaluate(READ)==before
    click('#btn-auto-form')
    click('[data-rec-mode=meta_top]')
    click('[data-rec-scope=full]')
    preview=p.locator('.rec-overview .power-pair b').inner_text()
    click('[data-plan=adopt]')
    committed=p.evaluate(READ)
    assert committed!=before
    p.reload(wait_until='domcontentloaded')
    ready()
    assert p.evaluate(READ)==committed
    assert p.locator('[data-squad-total]').first.inner_text()==preview
    (dest/f'{w}.json').write_text(json.dumps(dict(before=before,partial=changed,full=committed,
        preview=preview,screens=rows,errors=errors),ensure_ascii=False,indent=2),encoding='utf8')
    assert not errors
    assert all(rows[k]['visible']==6 for k in ('owned','ideal','filled'))
    p.close()
    return all(not e['cut'] and e['footer'] for e in rows.values())

def run(web,dest):
    dest.mkdir(parents=True,exist_ok=False)
    with local_web(web.resolve()) as origin,sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome',args=['--enable-webgl','--ignore-gpu-blocklist'])
        results=[walk(browser,origin,dest,w,h) for w,h in [(390,844),(844,390),(320,568),(568,320),(1440,810)]]
        browser.close()
        assert all(results),results

if __name__=='__main__':run(Path(sys.argv[1]),Path(sys.argv[2]))
