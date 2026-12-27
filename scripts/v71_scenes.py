"""Step only the presentation clock. Record real DOM positions separately from timing runs."""
import json
import sys
from pathlib import Path
from v3_film import local_web, sync_playwright

WATCH = """()=>{
 const a=window.a=__MYTHBORNE__;
 const old=a.startBattle.bind(a);
 a.startBattle=s=>old(s,3201);
 window.evidence={samples:[],parts:[],covers:[],calls:[],starts:{},first:{},issues:[],handoff:[]};
 const d=evidence, original=a.presentation.callout.bind(a.presentation);
 a.presentation.callout=(layer,c,...rest)=>{
   if(a.choreo.action)d.calls.push([a.choreo.action.time,c.targetUid,c.cls,c.text,c.revealAfter]);
   return original(layer,c,...rest)
 };
}"""
ARM = """()=>{
 a.loop=()=>{};
 for(const u of a.battleState.units)if(u.team==='player'){u.rage=100;u.plannedAction='ultimate'}
}"""
STEP = """mark=>{
 const d=evidence,g=a.gl,dt=1/60;
 const rect=el=>{const r=el.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]};
 const overlap=([x,y,X,Y],[u,v,U,V])=>Math.max(0,Math.min(X,U)-Math.max(x,u))*Math.max(0,Math.min(Y,V)-Math.max(y,v));
 for(let i=0;i<1400;i++){
   a.time+=dt;
   if(!a.choreo.hitstopTimer)a.portraitTime+=dt;
   a.updateState(dt,performance.now());
   const b=a.choreo.action;
   if(!b || b.cast.skillKind!=='ultimate')continue;
   if(b.cast.casterUid!==d.actor){
     d.actor=b.cast.casterUid;
     d.handoff.push([d.actor,b.time]);
   }
   const at=b.time-b.contactAt;
   const banner=a.presentation.banner;
   if(a.presentation.drawIfCovered && banner?.tag==='ultimate' && d.covers.length<3){
     const phase=1-banner.timer/banner.maxTimer;
     if(phase>=[.04,.46,.94][d.covers.length]){
       const p=a.presentation,fast=p.drawIfCovered;
       p.drawIfCovered=()=>false;
       a.renderWebGL();
       // Compare repeated full draws at the same clock as well as the fast path.
       // Record the full-vs-full control separately from the A/B check.
       const initial=g.canvas.toDataURL();
       a.renderWebGL();
       const full=g.canvas.toDataURL();
       if(initial!==full)(d.controls??=[]).push([phase,initial,full]);
       let covered;
       p.drawIfCovered=(...args)=>covered=fast.apply(p,args);
       a.renderWebGL();
       const actual=g.canvas.toDataURL();
       d.covers.push([phase,covered,full===actual,initial===full]);
       p.drawIfCovered=fast;
     }
   }
   if(b.phase!=='recovery')continue;
   if(!d.order){
     d.order=b.waveOrder;
     for(const [r,uid] of b.waveOrder.entries())d.starts[uid]=b.waveAt(r);
   }
   const brief=a.choreo.brief;
   if(brief.landed && brief.revealed) for(const e of brief.landed){
     if(d.order.includes(e.targetUid)&&!brief.revealed.includes(e.targetUid))
       d.issues.push([at,'premature',e.type,e.targetUid]);
   }
   const rows=[];
   for(const el of document.querySelectorAll('#fx-text-layer .float-text')){
     if(+getComputedStyle(el).opacity<.35)continue;
     const uid=el.dataset.target;
     const digits=el.querySelector('b');
     if(!digits||!uid)continue;
     if(!/^[-+]?[0-9]+$/.test(digits.textContent.trim()))continue;
     const box=rect(digits);
     const part=el.dataset.pair==='sum' && el.querySelector('span');
     rows.push({uid,box,kind:el.className,txt:el.innerText,part:part?rect(part):null});
     if(uid in d.starts && !(uid in d.first))d.first[uid]=at;
   }
   const conflicts=[];
   for(let j=0;j<rows.length;j++){
     const item=rows[j];
     if(item.box[0]<-1||item.box[2]>innerWidth+1||item.box[1]<0||item.box[3]>innerHeight)conflicts.push(['edge',item.uid]);
     if(item.part){
       if(item.part[0]<-1 || item.part[2]>innerWidth+1)d.parts.push([at,item.uid,'edge']);
       for(let k=0;k<j;k++)if(rows[k].part&&overlap(item.part,rows[k].part)>8)d.parts.push([at,item.uid,rows[k].uid]);
     }
     for(let k=0;k<j;k++)if(overlap(item.box,rows[k].box)>8)conflicts.push([item.uid,rows[k].uid]);
   }
   if(conflicts.length)d.issues.push([at,conflicts]);
   d.samples.push([at,rows.length,conflicts.length]);
   if(at>=mark){
     a.renderWebGL();
     return {at,rows,gl:g.gl.getError()};
   }
 }
 throw Error("No matching cast");
}"""

def run(web,tag,widths):
    dest=Path('output/playwright/v71')/tag
    dest.mkdir(parents=True,exist_ok=True)
    with local_web(Path(web).resolve()) as url, sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome',args=['--enable-webgl','--ignore-gpu-blocklist'])
        for w,h in [(390,844),(844,390),(1440,810),(320,568)]:
            if widths and str(w) not in widths:continue
            out=dest/f'{w}.json'
            assert not out.exists()
            p=browser.new_page(viewport={'width':w,'height':h},is_mobile=w<1000,has_touch=w<1000,
                               device_scale_factor=2 if w<1000 else 1,locale='zh-CN')
            errors=[]
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
            p.add_init_script("""localStorage.setItem('mythborne_settings_v1',
               JSON.stringify({quality:'high',battleSpeed:1,autoPlayCards:false}))""")
            p.goto(url,wait_until='domcontentloaded')
            p.wait_for_function('window.__MYTHBORNE__?.gl?.isReady()&&!document.querySelector("#opening").open')
            def click(sel):
                el=p.locator(sel+':visible').first
                (el.tap if w<1000 else el.click)()
            click('[data-open-modal=settings]')
            click('[data-manage]')
            assert '空白存档' in p.locator('.profile').nth(1).inner_text()
            with p.expect_file_chooser() as chooser:click('[data-import="1"]')
            chooser.value.set_files('docs/Mythborne-V5-Endgame.json')
            click('[data-accept]')
            p.wait_for_function('__MYTHBORNE__.save.slotIndex===1')
            click('[data-nav=campaign]')
            p.wait_for_function('__MYTHBORNE__.presentation && __MYTHBORNE__.gl.battleAssetsLoaded')
            p.evaluate(WATCH)
            click('#btn-launch-battle')
            p.wait_for_function("a.screen==='battle'&&!a.arrival.active&&!a.choreo.isBusy()")
            p.wait_for_timeout(420)
            p.screenshot(path=dest/f'{w}-hand.jpg',quality=91)
            p.evaluate(ARM)
            click('#btn-execute-arena')
            frames=[]
            for name,at in [('contact',.26),('wave',.83),('arrival',1.36),('total',1.89),('hold',2.36)]:
                data=p.evaluate(STEP,at)
                assert not data['gl'],data
                frames.append([name,data])
                p.screenshot(path=dest/f'{w}-{name}.jpg',quality=94)
            d=p.evaluate('evidence')
            if 'controls' in d:
                import base64
                from PIL import Image,ImageChops
                for phase,first,second in d.pop('controls'):
                    files=[]
                    for i,item in enumerate([first,second]):
                        path=dest/f'{w}-{phase:.3f}-full{i}.png'
                        path.write_bytes(base64.b64decode(item.split(',')[1]))
                        with Image.open(path) as source:files.append(source.convert('RGB'))
                    diff=ImageChops.difference(*files)
                    delta=[phase,sum(any(p) for p in diff.get_flattened_data()),max(v for _,v in diff.getextrema())]
                    d.setdefault('controlDelta',[]).append(delta)
                    print("Full draw repeat",delta,flush=True)
            d.update(frames=frames,errors=errors)
            out.write_text(json.dumps(d,ensure_ascii=False),encoding='utf8')
            print(w,d['actor'],[len(r['rows']) for _,r in frames],len(d['issues']),
                [round(1000*(d['first'][k]-v)) if k in d['first'] else None for k,v in d['starts'].items()],errors,flush=True)
            assert not errors and len(d['order'])==6
            if d['covers']:
                print('Cut frames', d['covers'],'subtotals',len(d['parts']),flush=True)
                assert [x[1] for x in d['covers']]==[False,True,False] and all(x[2] for x in d['covers'])
                assert not d['issues'] and not d['parts']
                times=[d['first'][k] for k in d['order']]
                assert all(d['starts'][k]-1e-5<=d['first'][k]<=d['starts'][k]+.34 for k in d['order'])
                assert all(y-x>.07 for x,y in zip(times,times[1:]))
            p.close()
        browser.close()

if __name__=='__main__':run(*sys.argv[1:3],sys.argv[3:])
