"""Compare release directories via isolated Chrome, default tactical endgame replay."""
import json, os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from v3_film import local_web

PROBE = """seed=>{
 const a=window.__MYTHBORNE__, g=a.gl, gl=g.gl;
 const data=window.results={frames:[],uploads:[],actions:[],before:g.getPerfSnapshot(),cold:a.coldStartMs};
 let last, draws=0, calls=0, prev, pending;
 const ext=seed.profile&&gl.getExtension('EXT_disjoint_timer_query_webgl2');
 data.gpu=[];

 if(seed.profile)for(const k of ['useProgram','bindTexture','blendFunc','bindVertexArray','activeTexture','uniform1i','uniform1f','uniform2f','uniform3fv','uniform4fv','uniform4f','enable','drawArrays','drawArraysInstanced','bufferSubData']){
   const f=gl[k].bind(gl);
   gl[k]=(...args)=>{calls++;if(k.startsWith('draw')) draws++;return f(...args)};
 }
 const upload=g.upload.bind(g);
 g.upload=(...args)=>{
   const t=performance.now(),r=upload(...args);
   data.uploads.push([args[1],t,performance.now()-t]);return r;
 };
 const start=a.startBattle.bind(a);
 a.startBattle=stage=>{data.start=performance.now();return start(stage,3201)};
 if(seed.stress){
   const execute=a.handleExecuteArena.bind(a);
   a.handleExecuteArena=()=>{
     if(a.battleState.round===1)for(const u of a.battleState.units)if(u.team==='player'){
       u.rage=100;u.plannedAction='ultimate';
     }
     return execute();
   };
 }
 const loop=a.loop.bind(a);
 a.loop=t=>{
   const begin=performance.now();
   if(ext && data.enter && data.frames.length%17===0){
     if(pending && gl.getQueryParameter(pending,gl.QUERY_RESULT_AVAILABLE)){
       if(!gl.getParameter(ext.GPU_DISJOINT_EXT))
         data.gpu.push(gl.getQueryParameter(pending,gl.QUERY_RESULT)/1e6);
       gl.deleteQuery(pending);
       pending=null;
     }
     if(!pending){
       pending=gl.createQuery();
       gl.beginQuery(ext.TIME_ELAPSED_EXT,pending);
       loop(t);
       gl.endQuery(ext.TIME_ELAPSED_EXT);
     }else loop(t);
   }else loop(t);
   const end=performance.now();
   if(!data.start)return;
   const b=a.choreo?.action;
   if(b && b!==prev)data.actions.push([begin,b.cast.casterUid,b.cast.skillKind,b.strong,b.hits.length]);
   prev=b;
   if(a.screen==='battle'&&!data.enter)data.enter=end;
   data.frames.push([begin,last?begin-last:begin-data.start,end-begin,draws,calls,+!!b?.strong]);
   last=begin;draws=calls=0;
   if(a.battleResult&&!data.end){
     data.end=end; data.after=g.getPerfSnapshot(); data.glError=gl.getError();
     data.bytes=performance.getEntriesByType('resource').reduce((s,e)=>s+e.encodedBodySize,0);
     data.result=[a.battleResult.winner,a.battleState.round,a.battleState.rngState,a.battleState.totalCardsPlayed];
     a.loop=loop;
   }
 };
}"""

def run(web, label, mode):
    mobile,profile,stress='touch' in mode,'profile' in mode,'stress' in mode
    folder=Path('output/playwright/refine')
    folder.mkdir(parents=True,exist_ok=True)
    out=folder/f'{label}-{"touch" if mobile else "desk"}.json'
    assert not out.exists(),out
    with local_web(web.resolve()) as origin, sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome',args=['--enable-webgl','--ignore-gpu-blocklist','--enable-precise-memory-info'])
        ctx=browser.new_context(viewport=dict(width=390,height=844) if mobile else dict(width=1440,height=810),
                                device_scale_factor=2 if mobile else 1,has_touch=mobile,is_mobile=mobile)
        p=ctx.new_page()
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('console',lambda m:errors.append(m.text[:300]) if m.type=='error' else None)
        p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
        p.add_init_script("""window.stalls=[]; new PerformanceObserver(l=>l.getEntries().forEach(e=>stalls.push([e.startTime,e.duration]))).observe({type:'longtask',buffered:true})""")
        p.add_init_script("""localStorage.setItem('mythborne_settings_v1',JSON.stringify({quality:'high',battleSpeed:%d}))""" % (1 if 'normal' in mode else 2))
        p.goto(origin,wait_until='domcontentloaded')
        p.wait_for_function('window.__MYTHBORNE__?.gl?.isReady()&&!document.querySelector("#opening")?.open')
        boot=p.evaluate('performance.now()')
        def click(sel):
            p.locator(sel+':visible').first.click()
        click('[data-open-modal=settings]')
        click('[data-manage]')
        assert '空白存档' in p.locator('.profile').nth(1).inner_text()
        with p.expect_file_chooser() as chooser:
            click('[data-import="1"]')
        chooser.value.set_files(os.environ.get('MYTHBORNE_REPLAY','docs/Mythborne-V5-Endgame.json'))
        click('[data-accept]')
        p.wait_for_function('__MYTHBORNE__.save.slotIndex===1')
        campaign=p.evaluate('performance.now()')
        click('[data-nav=campaign]')
        p.wait_for_selector('#btn-launch-battle:visible')
        campaign=p.evaluate('performance.now()')-campaign
        p.evaluate(PROBE,dict(profile=profile,stress=stress))
        click('#btn-launch-battle')
        p.wait_for_function('results.end>0',timeout=110000)
        data=p.evaluate('({...results,stalls,build:document.querySelector("script[src]").src.split("/").pop()})')
        data.update(campaign=campaign,boot=boot,errors=errors,version=browser.version,mode=mode)
        out.write_text(json.dumps(data),encoding='utf8')
        print(out,boot,data['after'],data['result'],errors,flush=True)
        browser.close()
        assert not errors and not data['glError'] and data['result'][0]=='player' and data['after']['qualityTier']=='high'

if __name__=='__main__':
    for spec in sys.argv[1:]:
        directory,label,mode=spec.split(',')
        run(Path(directory),label,mode)
