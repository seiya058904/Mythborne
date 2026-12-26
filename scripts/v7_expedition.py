"""Rehearse a full and a starter party through the public formation UI in an empty profile."""
from pathlib import Path
import argparse, json
from contextlib import nullcontext
from v3_film import local_web, sync_playwright

def tour(browser, url, out, w, h, full):
    phone=w<960
    ctx=browser.new_context(viewport={'width':w,'height':h},locale='zh-CN',is_mobile=phone,has_touch=phone)
    p=ctx.new_page()
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    p.set_default_timeout(12000)
    def press(s):
        e=p.locator(s+':visible').first
        if phone: e.tap()
        else: e.click()
    def take(label):
        p.wait_for_timeout(420)
        p.mouse.move(1,h-2)
        p.screenshot(path=out/f'{w}x{h}-{label}.jpg',quality=94)
        metrics=p.evaluate("""() => Object.fromEntries(['.squad-content','.scout-content','.route-content','.relic-rack','.squad-field','.campaign .sortie','.squad-field .fighter','.enemy-grid','.court'].map(sel=>{
          const el=document.querySelector(sel); if(!el)return [sel,[]]; const r=el.getBoundingClientRect();
          return [sel,[r.x,r.y,r.width,r.height,el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight].map(Math.round)]}))""")
        evidence[label]=metrics
    evidence={'errors':errors}
    try:
        p.goto(url,wait_until='domcontentloaded')
        p.wait_for_function("window.__MYTHBORNE__?.gl.isReady() && !document.querySelector('#opening')?.open")
        if full:
            p.evaluate("""()=>{const s=window.__MYTHBORNE__.save;
              s.formation=['pangu','yuanshi','laojun','nuwa','tongtian','yang_jian'];
              for(const id of [...s.formation,'sun_wukong','nezha','xingtian'])s.roster[id]={id,level:50,realm:4,stars:5,skillLv:5,awakened:true};
              s.equippedTreasures=['kaiti_axe','chaos_green_lotus','jade_disc_fate','hongmeng_ruler'];
              for(const id of s.equippedTreasures)s.treasures[id]={id,level:20,refine:5};
              s.clearedStages=Array.from({length:15},(_,i)=>1+Math.floor(i/3)+'-'+(1+i%3)).concat('endless-19');
              s.endlessFloor=20;
              s.deckScrolls=['array_bagua','array_zhuxian','art_battle_drum','art_divine_focus'];
              s.unlockedScrolls=[...new Set(s.unlockedScrolls.concat(s.deckScrolls))];
            }""")
        press('[data-nav=campaign]')
        p.wait_for_selector('.campaign.workbench')
        if phone:press('[data-pane-to=squad]')
        p.wait_for_timeout(350)
        take('full' if full else 'start')
        if opt.quick:return
        if phone:press('[data-pane-to=enemy]');take('enemy')
        press('[data-scout]:not([data-scout="-1"])')
        take('detail')
        press('[data-scout="-1"]')
        if phone:press('[data-pane-to=route]');take('route')
        press('[data-select-ch="1"]')
        if phone:press('[data-pane-to=squad]')
        for tab in ['deck','synergy','presets','formation']:
            press('nav [data-camp-tab='+tab+']')
            take(tab)
        press('[data-plan=reserves]')
        take('bench')
        press('[data-plan=reserves]')
        press('#btn-auto-form')
        take('auto')
        press('[data-plan=cancel]')
        press('[data-plan=mode]')
        press('[data-plan=mode]')
        press('#btn-launch-battle')
        p.wait_for_selector('.battle-heading',state='attached')
        assert not errors, errors
    finally:
        (out/f'{w}x{h}.json').write_text(json.dumps(evidence,ensure_ascii=False,indent=1),encoding='utf8')
        print(w,h,errors,[(k,v[4:]) for k,v in evidence.get('full',{}).items() if any(v[4:])],flush=True)
        ctx.close()

if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('web')
    cli.add_argument('out',type=Path)
    cli.add_argument('--sizes',default='1440x810,390x844')
    cli.add_argument('--quick',action='store_true')
    cli.add_argument('--starter',action='store_true')
    opt=cli.parse_args()
    opt.out.mkdir(parents=True,exist_ok=True)
    with (nullcontext(opt.web) if opt.web.startswith('http://127.0.0.1:') else local_web(Path(opt.web).resolve())) as origin,sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome',args=['--enable-webgl','--ignore-gpu-blocklist'])
        for size in opt.sizes.split(','):
            tour(browser,origin,opt.out,*map(int,size.split('x')),not opt.starter)
        browser.close()
