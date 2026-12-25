#!/usr/bin/env python3
"""Verify real formation gestures, replacement rolls and reload in an isolated V4 build.

Generate the mature fixture using v3_film_cast.js first.
python -X utf8 scripts/qa_v3_swipe.py --web dist --cast casting-take-02 --name swipe-check
"""
from __future__ import annotations

import argparse
import json
import re

from playwright.sync_api import sync_playwright
from v3_film import OUTPUT, ROOT, local_web, verify_web
from v3_film_present import READY, write

SIZES=[(393,852),(320,568),(844,390),(768,1024),(1366,768)]
DRAGS=[(0,1,25),(0,3,30),(3,0,560)]
SNAP="""()=>{
  const g=window.__MYTHBORNE__,c=document.querySelector('.squad-content');
  return {screen:g.screen,picker:g.book.picker,id:g.book.id,party:g.save.formation,
    power:document.querySelector('[data-squad-total]')?.textContent,
    events:window.__dragEvents?.splice(0),ghost:!!document.querySelector('.moving-card'),
    commit:document.querySelector('[data-book=commit]')?.innerText.trim(),
    scroll:c&&[c.scrollTop,c.clientHeight,c.scrollHeight]};
}"""
POWER="""el=>{
  const bounds=el.getBoundingClientRect();
  return [...el.querySelectorAll('span,del,b,em')].map(node=>{
    const range=document.createRange();
    range.selectNodeContents(node);
    const parts=[...range.getClientRects()].filter(r=>r.width>0&&r.height>0);
    return {text:node.innerText.trim(),lines:parts.length,
      contained:parts.every(r=>r.left>=Math.max(0,bounds.left)-1&&r.right<=Math.min(innerWidth,bounds.right)+1)};
  });
}"""


def replay(browser, origin, size, save, out):
    w,h=size
    touch=w<1200
    out.mkdir()
    context=browser.new_context(viewport={'width':w,'height':h},has_touch=touch,locale='zh-CN',
                                device_scale_factor=1,service_workers='block',accept_downloads=False)
    context.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
    page=context.new_page()
    page.set_default_timeout(7200)
    log=dict(size=size,touch=touch,drags=[],nav=[],errors=[])
    page.on('framenavigated',lambda f:log['nav'].append(f.url))
    page.on('pageerror',lambda e:log['errors'].append(str(e)))
    page.on('console',lambda m:log['errors'].append(m.text[:220]) if m.type=='error' else None)
    page.add_init_script(f"""if(location.origin==={json.dumps(origin)}&&!localStorage.getItem('mythborne_save_v1_slot_0'))
       localStorage.setItem('mythborne_save_v1_slot_0',{json.dumps(json.dumps(save))});""")
    session=context.new_cdp_session(page)

    def press(q):
        control=page.locator(q+':visible').first
        if touch:control.tap()
        else:control.click()

    def center(q):
        b=page.locator(q).bounding_box()
        return b['x']+b['width']*.5,b['y']+b['height']*.5

    def trial(a,b,hold):
        x,y=a
        u,v=b
        if touch:
            # Browser input, not JS dispatchEvent: exercise native gesture
            # recognition, pointercancel, root history navigation and panning.
            for n in range(18):
                point=dict(x=x+(u-x)*n/17,y=y+(v-y)*n/17,id=1)
                session.send('Input.dispatchTouchEvent',dict(type='touchMove' if n else 'touchStart',touchPoints=[point]))
                page.wait_for_timeout(17 if n else hold)
            session.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
        else:
            page.mouse.move(x,y)
            page.mouse.down()
            page.wait_for_timeout(hold)
            page.mouse.move(u,v,steps=18)
            page.mouse.up()
        page.wait_for_timeout(610)
        assert len(log['nav'])==1,log['nav']

    def unchanged():
        row=page.evaluate(SNAP)
        assert row['screen']=='campaign' and not row['ghost'],row
        assert row['party']==save['formation'] and row['power']==before['power'],row
        assert page.evaluate("localStorage.getItem('mythborne_save_v1_slot_0')")==raw,'Preview wrote to the save'
        return row

    def cancel():
        press('[data-book=cancel]')
        page.wait_for_selector('[data-form-slot="0"]')
        page.wait_for_timeout(370)
        return unchanged()

    def inspect_power(same,expected=None):
        r=page.locator('.proposal .power-compare').evaluate(POWER)
        assert len(r)==4 and all(k['lines']==1 and k['contained'] for k in r),r
        label,old,new,delta=[k['text'] for k in r]
        assert label=='全阵' and old==(expected or before['power']) and (old==new)==same,r
        if not same:
            number=lambda s:int(s.replace(',','').replace('−','-'))
            assert number(new)-number(old)==number(delta),r
        return r

    def commit(hero,direction,old):
        press('[data-form-slot="0"]')
        press('[data-candidate='+hero+']')
        page.wait_for_timeout(460)
        record=log[direction]=dict(preview=inspect_power(False,old))
        target=record['preview'][2]['text']
        # The old downward gradient painted a solid box on top of all digits
        # while they were rolling. A screenshot of the final header misses it.
        press('[data-book=commit]')
        counter=page.locator('.power-rise.'+direction+' .power-digits .counting')
        counter.wait_for(state='attached')
        page.wait_for_timeout(360)
        record['roll']=counter.evaluate("""el=>({
          text:el.textContent,background:getComputedStyle(el).backgroundImage,
          children:el.childElementCount,visible:el.getBoundingClientRect().width>0
        })""")
        page.screenshot(path=out/('power-'+direction+'.png'))
        pulse=record['roll']
        assert pulse['background']=='none' and pulse['children']>1 and pulse['visible'],pulse
        page.wait_for_function("v=>document.querySelector('[data-squad-total]')?.textContent===v",arg=target)
        record['confirmed']=page.evaluate(SNAP)
        assert record['confirmed']['party'][0]==hero,record
        page.reload(wait_until='domcontentloaded',timeout=30000)
        page.wait_for_function(READY,timeout=30000)
        press('[data-nav=campaign]')
        page.wait_for_timeout(740)
        record['reloaded']=page.evaluate(SNAP)
        assert record['reloaded']['party']==record['confirmed']['party'] and record['reloaded']['power']==target,record
        return target

    try:
        page.goto(origin,wait_until='domcontentloaded',timeout=30000)
        page.wait_for_function(READY,timeout=30000)
        page.evaluate("""()=>{
          window.__dragEvents=[];
          for(const name of ['pointercancel','pointerdown','pointerup','click','touchcancel'])
            document.addEventListener(name,e=>__dragEvents.push([name,e.pointerType,e.target.tagName,Math.round(e.timeStamp)]),true)
        }""")
        press('[data-nav=campaign]')
        page.wait_for_timeout(800)
        raw=page.evaluate("localStorage.getItem('mythborne_save_v1_slot_0')")
        before=log['before']=page.evaluate(SNAP)
        assert before['party']==save['formation'] and int(before['power'].replace(',',''))>=100000,before
        page.screenshot(path=out/'initial.png')
        for src,dst,hold in DRAGS:
            grip=center(f'[data-form-slot="{src}"] .commander')
            target=center(f'[data-form-slot="{dst}"]')
            trial(grip,target,hold)
            row=page.evaluate(SNAP)
            expected=list(save['formation'])
            expected[src],expected[dst]=expected[dst],expected[src]
            log['drags'].append(dict(src=src,dst=dst,hold=hold,swapped=row))
            assert row['screen']=='campaign' and not row['ghost'] and row['power']==before['power'],row
            assert row['party']==expected and [e[0] for e in row['events']]==['pointerdown','pointerup'],row
            assert page.evaluate("JSON.parse(localStorage.getItem('mythborne_save_v1_slot_0')).formation")==expected
            page.screenshot(path=out/f'swap-{src}-{dst}.png')
            press('[data-plan=undo]')
            page.wait_for_timeout(370)
            raw=page.evaluate("localStorage.getItem('mythborne_save_v1_slot_0')")
            assert json.loads(raw)['formation']==save['formation']
            log['drags'][-1]['afterUndo']=unchanged()

        # A mature cast may already use Tang Sanzang. Choose an actual reserve.
        reserve=min((v for v in save['roster'].values() if v['id'] not in save['formation']),
                    key=lambda v:v['level'])['id']

        if w==320:
            # Use a real unequal replacement. The six-digit before/after pair
            # and its five-digit decrease used to split off their last digits.
            press('[data-form-slot="0"]')
            press(f'[data-candidate={reserve}]')
            page.wait_for_timeout(460)
            log['replacement']=inspect_power(False)
            page.screenshot(path=out/'replacement.png')
            cancel()

        if w in (320,844):
            grip=('[data-form-slot="3"] .hero-name' if w==320 else
                  '.squad-content .arrange-heading:has([data-camp-tab=synergy]) h3')
            row=unchanged()
            if row['scroll'][2]>row['scroll'][1]+1:
                x,y=center(grip)
                assert page.locator(grip).evaluate("e=>{const b=e.getBoundingClientRect();return e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))}")
                trial((x,y),(x,y-min(125,y*.36)),30)
                after=log['pan']=unchanged()
                assert after['scroll'][0]>row['scroll'][0] and any(e[0]=='pointercancel' for e in after['events']),after
                page.screenshot(path=out/'pan.png')
                if w==320:
                    x,y=center(grip)
                    trial((x,y),(x,y+105),30)
                    again=log['reversePan']=unchanged()
                    assert again['scroll'][0]<after['scroll'][0],again
            elif w==320:
                raise AssertionError('Expected a scrollable narrow squad')
        assert not log['errors'] and len(log['nav'])==1,log['errors']
        if w in (320,1366):
            lower=commit(reserve,'down',before['power'])
            restored=commit(save['formation'][0],'up',lower)
            assert restored==before['power']
            assert not log['errors'] and len(log['nav'])==3,log['errors']
        print(size,'gesture and power checks passed',flush=True)
    except Exception:
        page.screenshot(path=out/'interruption.png')
        raise
    finally:
        write(out/'trace.json',log)
        context.close()


def main():
    cli=argparse.ArgumentParser()
    cli.add_argument('--web',default='dist')
    cli.add_argument('--cast',required=True)
    cli.add_argument('--name',required=True)
    args=cli.parse_args()
    if not all(re.fullmatch('[A-Za-z0-9_-]+',x) for x in [args.name,args.cast]):
        raise ValueError('Invalid folder')
    save=json.loads((OUTPUT/args.cast/'cast.json').read_text(encoding='utf-8'))['save']
    web=(ROOT/args.web).resolve()
    digest=verify_web(web)
    out=OUTPUT/args.name
    out.mkdir(parents=True,exist_ok=False)
    with local_web(web) as origin,sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-webgl','--ignore-gpu-blocklist'])
        try:
            write(out/'input.json',dict(buildSha256=digest,browser=browser.version,fixture=args.cast,sizes=SIZES))
            for size in SIZES:
                replay(browser,origin,size,save,out/f'{size[0]}x{size[1]}')
        finally:
            browser.close()
    assert verify_web(web)==digest


if __name__=='__main__':
    main()
