"""Follow a whole forced first round on the production arena. No timing claims."""
import json
import sys
from pathlib import Path
from v3_film import local_web, sync_playwright

SETUP = """speed=>{
 const a=window.a=__MYTHBORNE__;
 const launch=a.startBattle.bind(a);
 a.startBattle=s=>launch(s,3201);
 a.settings.battleSpeed=speed;
 a.battleAutoPlay=false;
 window.samples={casts:[],speed,events:[],gaps:[],time:0,first:[],wards:[]};
 const call=a.presentation.callout.bind(a.presentation);
 a.presentation.callout=(layer,c,...args)=>{
   const act=a.choreo.action;
   samples.events.push([samples.time,act?.cast.casterUid,c.targetUid,c.cls,c.text,c.revealAfter]);
   return call(layer,c,...args)
 };
 window.previous=null;
 window.seenDigits=new WeakMap();
}"""
TRACK = """([actor,age])=>{
 const dt=1/60,d=samples;
 for(let j=0;j<4800;j++){
   a.time+=dt; d.time+=dt;
   if(!a.choreo.hitstopTimer)a.portraitTime+=dt;
   a.updateState(dt,performance.now());
   const b=a.choreo.action;
   if(previous!==b){
     if(previous)d.casts.at(-1).end=d.time;
     if(b){
       if(d.casts.length)d.gaps.push(d.time-d.casts.at(-1).end);
       d.casts.push({id:b.cast.casterUid,skill:b.cast.skillName,start:d.time});
     }
     previous=b;
   }
   if(!b)continue;
   const c=d.casts.at(-1);
   if(b.phase!=='recovery')continue;
   if(!c.contact)c.contact=d.time;
   if(!c.seal && a.choreo.sealedAt!=null)c.seal=d.time;
   for (const el of document.querySelectorAll('#fx-text-layer .float-text')){
     if(getComputedStyle(el).opacity<.35)continue;
     const ward=el.querySelector('.ft-ward');
     if(ward && getComputedStyle(ward).opacity>=.35 && seenDigits.get(ward)!==ward.textContent){
       d.wards.push([d.time,c.id,el.dataset.target,ward.textContent]);
       seenDigits.set(ward,ward.textContent);
     }
     const n=el.querySelector('b')?.textContent;
     if(!n || seenDigits.get(el)===n)continue;
     seenDigits.set(el,n);
     d.first.push([d.time,c.id,el.dataset.target,el.className,n,el.dataset.pair]);
   }
   if(c.id.endsWith(actor)&&d.time-c.contact>=age){
     a.renderWebGL();
     if(a.gl.gl.getError())throw Error('WebGL');
     return c;
   }
 }
 throw Error(JSON.stringify(d.casts));
}"""

def run(web, dest):
    dest.mkdir(parents=True, exist_ok=False)
    with local_web(web.resolve()) as origin,sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome',args=['--enable-webgl','--ignore-gpu-blocklist'])
        for speed in (1,2):
            p=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,
                               device_scale_factor=1,locale='zh-CN')
            errors=[]
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.goto(origin,wait_until='domcontentloaded')
            p.wait_for_function('window.__MYTHBORNE__?.gl.isReady()&&!document.querySelector("#opening").open')
            def tap(sel):p.locator(sel+':visible').first.tap()
            tap('[data-open-modal=settings]')
            tap('[data-manage]')
            assert '空白存档' in p.locator('.profile').nth(1).inner_text()
            with p.expect_file_chooser() as chooser:tap('[data-import="1"]')
            chooser.value.set_files('docs/Mythborne-V5-Endgame.json')
            tap('[data-accept]')
            p.wait_for_function('__MYTHBORNE__.save.slotIndex===1')
            tap('[data-nav=campaign]')
            p.wait_for_function('__MYTHBORNE__.presentation && __MYTHBORNE__.gl.battleAssetsLoaded')
            p.evaluate(SETUP,speed)
            tap('#btn-launch-battle')
            p.wait_for_function("a.screen==='battle'&&!a.arrival.active&&!a.choreo.isBusy()")
            # A wounded team exercises sustained party healing as well as wards.
            p.evaluate("""()=>{
              a.loop=()=>{};
              for(const u of a.battleState.units)if(u.team==='player'){
                u.rage=100;u.plannedAction='ultimate';u.hp=Math.floor(u.maxHp*.81)
              }
            }""")
            tap('#btn-execute-arena')
            for actor,mark in [('leizhenzi',1.88),('sun_wukong',.38),('nuwa',.83),
                               ('wen_zhong',.8),('ao_bing',.52),('pangu',.49)]:
                p.evaluate(TRACK,[actor,mark/speed])
                p.screenshot(path=dest/f'{speed}-{actor}.jpg',quality=91)
                if actor=='nuwa':
                    p.evaluate(TRACK,[actor,1.58/speed])
                    p.screenshot(path=dest/f'{speed}-wards.jpg',quality=91)
            data=p.evaluate('samples')
            data['errors']=errors
            (dest/f'{speed}.json').write_text(json.dumps(data,ensure_ascii=False),encoding='utf8')
            print(speed,len(data['casts']),len(data['events']),len(data['first']),data['gaps'],errors,flush=True)
            assert len(data['casts'])==6 and not any(data['gaps']) and not errors
            if data['wards']:
                final={uid:txt for _,src,uid,txt in data['wards'] if src.endswith('nuwa')}
                amounts=[int(row[4].split('+')[-1]) for row in data['events']
                         if row[1] and row[1].endswith('nuwa') and row[3]=='ft-shield']
                # The bond ratio changes the six surplus heals. Check every
                # rendered recipient against its own engine events.
                assert len(final)==6 and len(amounts)==12
                for uid,txt in final.items():
                    hits=[int(row[4].split('+')[-1]) for row in data['events']
                          if row[1] and row[1].endswith('nuwa') and row[2]==uid and row[3]=='ft-shield']
                    assert int(txt.split('+')[-1])==sum(hits)
                    if uid=='p_1_pangu':
                        assert len(hits)==7 and txt.startswith('盾×7 +')
                assert sum(int(v.split('+')[-1]) for v in final.values())==sum(amounts)
                print('wards',sum(amounts),final['p_1_pangu'],flush=True)
            p.close()
        browser.close()

if __name__=='__main__':run(Path(sys.argv[1]),Path(sys.argv[2]))
