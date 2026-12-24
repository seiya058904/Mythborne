#!/usr/bin/env python3
"""Run the first campaign reward loop and an unlocked ascension replay.

A clean temporary origin is used for every run. Only the optional replay starts from
an existing v3_film_cast.js save. Do not time frames using screenshot runs.
"""
import argparse
import json
import re

from v3_choreography import ROOT, source_browser
from v3_film_hands import READY

OUT=ROOT/'output/v3/films'
INSPECT="""()=>{
 const s=game.save;
 const bounds=el=>{const r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)};
 const hiddenText=el=>{
   // Decorative seals may extend outside buttons. Test actual text fragments
   // against non-scrollable clipping ancestors instead of using scrollWidth.
   const cursor=document.createTreeWalker(el,NodeFilter.SHOW_TEXT), range=document.createRange(), clipped=[];
   for(let text=cursor.nextNode();text;text=cursor.nextNode()){
     if(!text.data.trim()||text.parentElement.closest('.sr-label'))continue;
     range.selectNodeContents(text);
     const fragments=[...range.getClientRects()].filter(v=>v.width>0 && v.height>0);
     for(let node=text.parentElement;node&&node!==el.parentElement;node=node.parentElement){
       const css=getComputedStyle(node), r=node.getBoundingClientRect();
       const x=['clip','hidden'].includes(css.overflowX),y=['clip','hidden'].includes(css.overflowY);
       if(fragments.some(b=>x&&(b.left<r.left-2||b.right>r.right+2)||y&&(b.top<r.top-3||b.bottom>r.bottom+3))){
         clipped.push(text.data.trim().slice(0,32));break;
       }
     }
   }
   return clipped;
 };
 const records=[...document.querySelectorAll('button')].filter(el=>el.clientWidth&&el.clientHeight).map(el=>{
   const [x,y,w,h]=bounds(el), a=x+w/2, b=y+h/2;
   return {keys:el.id||Object.entries(el.dataset).flat().join('/'),name:el.getAttribute('aria-label')||el.innerText.slice(0,38),
     box:[x,y,w,h],disabled:el.disabled,clippedText:hiddenText(el),
     hit:el.contains(document.elementFromPoint(a,b))};
 });
 return {ms:performance.now(),screen:game.screen,buttons:records,gold:s.gold,jade:s.jade,party:s.formation,
   stage:game.battleStage?.id,round:game.battleState?.round,theme:document.body.className,focus:document.activeElement?.tagName};
}"""


def run(browser,url,size,args,out,save=None):
    w,h=size
    touch=w<1024
    path=out/(('replay-' if save else 'first-')+str(w))
    path.mkdir()
    result={'size':size,'steps':{},'errors':[]}
    page=browser.new_page(viewport={'width':w,'height':h},has_touch=touch,locale='zh-CN',device_scale_factor=1)
    page.set_default_timeout(7500)
    page.on('console',lambda m:result['errors'].append(m.text[:300]) if m.type=='error' else None)
    page.on('pageerror',lambda e:result['errors'].append(str(e)))
    if save:
        data=json.dumps(save,ensure_ascii=False)
        page.add_init_script(f"if(!localStorage.getItem('mythborne_save_v1_slot_0'))localStorage.setItem('mythborne_save_v1_slot_0',{json.dumps(data)})")

    def snap(name,delay=0):
        if delay: page.wait_for_timeout(delay)
        row=page.evaluate(INSPECT)
        result['steps'][name]=row
        page.screenshot(path=path/(name+'.png'))
        return row

    def use(selector):
        key=page.locator(selector+':visible').first
        if touch: key.tap()
        else: key.click()

    def reachable(step,button):
        entry=next(b for b in result['steps'][step]['buttons'] if b['keys']==button)
        assert entry['hit'] and not entry['disabled'] and not entry['clippedText'],(step,button,entry)

    def roster():
        return page.evaluate("""()=>{ const s=game.save;return {gold:s.gold,jade:s.jade,formation:s.formation,hero:s.roster.sun_wukong,clears:s.clearedStages}}""")

    def rite_view():
        use('[data-destiny=sun_wukong]')
        page.wait_for_selector('[data-rite-act=next]')
        snap('offer',620)
        use('[data-form=old]')
        snap('old',550)
        use('[data-form=new]')
        assert page.locator('[data-form=new]').get_attribute('aria-pressed')=='true'
        snap('new',620)
        reachable('new','riteAct/next')

    def first():
        result['initial']=roster()
        assert not result['initial'].get('hero') and not result['initial']['clears']
        use('[data-nav=campaign]')
        snap('camp',750)
        reachable('camp','btn-launch-battle')
        assert page.evaluate('game.settings.autoPlayCards && game.settings.battleSpeed===1')
        use('#btn-launch-battle')
        page.wait_for_function('game.battleStage?.id==="1-1"')
        snap('dealing',335)
        snap('opening',800)
        snap('combat',2300)
        page.wait_for_selector('[data-result-companion=sun_wukong]',timeout=65000)
        snap('win')
        snap('award',550)
        snap('settled',1190)
        reachable('settled','resultCompanion/sun_wukong')
        result['earned']=roster()
        reward=page.evaluate('game.battleResult.reward')
        result['reward']=reward
        assert result['earned']['hero']['id']=='sun_wukong' and reward['companion']=='sun_wukong'
        assert result['earned']['gold']==result['initial']['gold']+reward['gold']
        assert result['earned']['jade']==result['initial']['jade']+reward['jade']
        use('[data-result-companion=sun_wukong]')
        page.wait_for_selector('[data-destiny=sun_wukong]')
        snap('recruit',650)
        reachable('recruit','destiny/sun_wukong')
        rite_view()
        use('[data-rite-act=next]')
        page.wait_for_selector('[data-purchase]')
        snap('train',550)
        use('[data-step-to="10"]')
        snap('preview',250)
        buy=page.locator('[data-purchase]')
        assert buy.is_enabled()
        cost=int(buy.get_attribute('data-cost'))
        use('[data-purchase]')
        snap('growth',500)
        snap('advanced',1010)
        result['trained']=roster()
        assert result['trained']['hero']['level']==10 and result['trained']['gold']==result['earned']['gold']-cost
        use('[data-book=equip]')
        snap('swap',450)
        use('[data-book=cancel]')
        assert roster()==result['trained']
        snap('cancel',350)
        use('[data-book=equip]')
        use('[data-book=commit]')
        snap('placed',740)
        result['placed']=roster()
        assert 'sun_wukong' in result['placed']['formation']
        page.reload(wait_until='domcontentloaded')
        page.wait_for_function(READY,timeout=30000)
        page.evaluate('window.game=window.__MYTHBORNE__;void 0')
        assert roster()==result['placed']
        snap('home',650)
        use('[data-nav=campaign]')
        snap('next',500)

    def replay():
        result['initial']=roster()
        assert result['initial']['hero'].get('awakened')
        use('[data-nav=roster]')
        page.wait_for_selector('[data-candidate=sun_wukong]')
        snap('book',600)
        use('[data-candidate=sun_wukong]')
        snap('details',650)
        rite_view()
        use('[data-rite-act=next]')
        page.wait_for_selector('[data-drums]',state='attached')
        start=page.evaluate('performance.now()')
        for at in [90,510,1030,1600,2300,3100,3850]:
            page.wait_for_timeout(max(0,start+at-page.evaluate('performance.now()')))
            snap('rite-'+str(at))
        reachable('rite-3850','riteAct/accept')
        use('[data-rite-act=accept]')
        snap('back',480)
        assert roster()==result['initial']
        use('[data-rite-act=back]')
        snap('exit',420)
        assert page.evaluate("game.screen==='roster' && !document.querySelector('.destiny')")

    try:
        page.goto(url,wait_until='domcontentloaded',timeout=30000)
        page.wait_for_function(READY,timeout=30000)
        page.evaluate("""seed=>{
            window.game=window.__MYTHBORNE__;
            const original=game.startBattle.bind(game);
            game.startBattle=stage=>original(stage,seed);
        }""",args.seed)
        snap('start',140)
        snap('title',1110)
        (replay if save else first)()
        if result['errors']: raise RuntimeError(result['errors'])
        print(path.name,'ok',flush=True)
    except Exception:
        snap('failure')
        raise
    finally:
        (path/'flow.json').write_text(json.dumps(result,ensure_ascii=False,indent=1),'utf-8')
        page.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--name',required=True)
    parser.add_argument('--cast',help='Also exercise a v3_film_cast.js mature profile')
    parser.add_argument('--replay-only',action='store_true')
    parser.add_argument('--screens',nargs='+',default=['1280x720','393x852','844x390'])
    parser.add_argument('--seed',type=int,default=2719)
    args=parser.parse_args()
    if args.replay_only and not args.cast: parser.error('--replay-only requires --cast')
    for raw in [args.name,args.cast]:
        if raw and not re.fullmatch(r'[A-Za-z0-9-]+',raw): raise ValueError('Bad capture name')
    out=OUT/args.name
    out.mkdir(parents=True,exist_ok=False)
    mature=json.loads((OUT/args.cast/'cast.json').read_text('utf-8'))['save'] if args.cast else None
    with source_browser() as (browser,url):
        for shape in args.screens:
            size=tuple(map(int,shape.split('x')))
            if not args.replay_only: run(browser,url,size,args,out)
            if mature: run(browser,url,size,args,out,mature)
