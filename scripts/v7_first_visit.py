"""Measure a cold context from navigation through first settings and navigation. No warm-up pass."""
from pathlib import Path
import json,sys
from v3_film import local_web, sync_playwright

INIT = """() => {
const data=window.firstVisit={frames:[],tasks:[],views:{},events:[]};
localStorage.setItem('mythborne_settings_v1',JSON.stringify({quality:'high'}));
new PerformanceObserver(list=>list.getEntries().forEach(e=>data.tasks.push([e.startTime,e.duration]))).observe({type:'longtask',buffered:true});
const close=HTMLDialogElement.prototype.close;
HTMLDialogElement.prototype.close=function(...args){
 if(this.id==='opening')data.ready=performance.now();
 return close.apply(this,args);
};
let prev;
function watch() {
 const now=performance.now(), a=window.__MYTHBORNE__;
 if(data.ready){
   data.frames.push([now,now-(prev??data.ready)]);
   if(a.panel && !data.panel)data.panel=now;
   if(a.gl.battleAssetsLoaded && !data.battle)data.battle=now;
   if(a.battleMod && !data.chunks)data.chunks=now;
 }
 prev=data.ready?now:undefined;
 requestAnimationFrame(watch);
}
requestAnimationFrame(watch);
addEventListener('click',ev=>{
 const el=ev.target.closest('button');
 const view=el?.dataset.openModal || el?.dataset.nav;
 if(!view)return;
 const t=performance.now();
 const check=()=>{
   const found=view==='settings'?document.querySelector('.sheet-settings #set-auto'):document.querySelector('[data-screen='+view+']');
   if(found && found.getClientRects().length){
     const dom=performance.now();
     requestAnimationFrame(()=>data.views[view]=[t,dom-t,performance.now()-t]);
   }else if(performance.now()-t<6000)requestAnimationFrame(check);
 };
 requestAnimationFrame(check);
},true);
}"""
def run(web,tag,n):
    out=Path('output/playwright/phase2')/tag
    out.mkdir(exist_ok=True,parents=True)
    with local_web(Path(web).resolve()) as url,sync_playwright() as pw:
        for w,h,cpu in [(390,844,4),(1440,810,1)]:
            for i in range(n):
                b=pw.chromium.launch(channel='chrome',args=['--enable-webgl','--ignore-gpu-blocklist'])
                ctx=b.new_context(viewport=dict(width=w,height=h),has_touch=cpu>1,is_mobile=cpu>1,device_scale_factor=2 if cpu>1 else 1)
                p=ctx.new_page()
                errors=[]
                p.on('pageerror',lambda e:errors.append(str(e)))
                p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
                p.on('console',lambda m:errors.append(m.text[:150]) if m.type=='error' else None)
                if cpu>1:ctx.new_cdp_session(p).send('Emulation.setCPUThrottlingRate',dict(rate=cpu))
                p.add_init_script('('+INIT+')()')
                p.goto(url,wait_until='domcontentloaded')
                p.wait_for_function('firstVisit.ready>0')
                def click(sel):
                    el=p.locator(sel+':visible').first
                    (el.tap if cpu>1 else el.click)()
                def view(name):
                    p.wait_for_function('name=>firstVisit.views[name]',arg=name,timeout=8000)
                # Even trials leave the title undisturbed. Odd trials tap right away.
                if i%2==0:p.wait_for_timeout(2500)
                click('[data-open-modal=settings]')
                view('settings')
                p.wait_for_timeout(300)
                click('[data-close-modal]')
                for page in ['roster','packs','campaign']:
                    click('[data-nav='+page+']')
                    view(page)
                    p.wait_for_timeout(300)
                p.wait_for_function('firstVisit.battle && firstVisit.chunks')
                r=p.evaluate("""()=>({...firstVisit,assets:performance.getEntriesByType('resource')
                  .map(e=>[e.name.split('/').pop(),e.startTime,e.responseEnd,e.encodedBodySize]),
                  gpu:__MYTHBORNE__.gl.gl.getParameter(__MYTHBORNE__.gl.gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)})""")
                r.update(version=b.version,cpu=cpu,errors=errors,immediate=bool(i%2))
                (out/f'{w}-{i}.json').write_text(json.dumps(r),encoding='utf8')
                frames=[d for t,d in r['frames'] if t-r['ready']<2200]
                print(tag,w,i,round(r['ready']),round(max(frames)),sum(x>33.4 for x in frames),[round(x[2]) for x in r['views'].values()],round(r['battle']-r['ready']),r['gpu'][:85],errors,flush=True)
                b.close()
                assert not errors
if __name__=='__main__':run(sys.argv[1],sys.argv[2],int(sys.argv[3]))
