"""Paired Chrome release runs. New context and process per trial, no shared save slots."""
import argparse
import json
from pathlib import Path

from v3_film import local_web, sync_playwright
from v7_first_visit import INIT
from v7_perf import PROBE

ROOT = Path('output/playwright/v71')
VIEWS = {390:844, 1440:810, 844:390, 360:740}
OBSERVE = """() => {
 const d=firstVisit; d.long=[]; d.load=[];
 if(PerformanceObserver.supportedEntryTypes.includes("long-animation-frame"))
   new PerformanceObserver(l=>l.getEntries().forEach(e=>d.long.push([e.startTime,e.duration,e.renderStart,e.styleAndLayoutStart,
     e.scripts.map(s=>[s.sourceFunctionName,s.duration,s.forcedStyleAndLayoutDuration,s.invoker])]))).observe({type:"long-animation-frame",buffered:true});
 const start=requestAnimationFrame;
 function watch(){
   const a=window.__MYTHBORNE__;
   if (!a?.gl) return start(watch);
   const g=a.gl;
   for(const [obj,methods] of [[a,["renderUi","primeBattleSurfaces","beginBattle","prepareCourt"]],[g,["warmUpShaders","upload","checked"]]])
     for(const method of methods) {
       const fn=obj[method];
       if (!fn)continue;
       obj[method]=function(...args){
         const t=performance.now(), val=fn.apply(this,args), dt=performance.now()-t;
         if(dt>=.4)d.load.push([method,t,dt,method==="upload"?args[1]:null]);
         return val;
       };
     }
 }
 start(watch);
}"""
EXTRA = """() => {
 const a=__MYTHBORNE__,d=results,gl=a.gl.gl;
 d.calls={};d.phases=[];d.signals=[];d.heaps=[];
 if(d.profile) for (const k of ["bufferSubData","bindBuffer","drawArraysInstanced","uniform1f","drawArrays","uniform4fv","uniform2f","bindTexture","useProgram"]){
   const fn=gl[k].bind(gl);
   gl[k]=(...args)=>{d.calls[k]=(d.calls[k]||0)+1;return fn(...args)};
 }
 let prev, lastHeap=0;
 const update=a.updateState.bind(a);
 a.updateState=(...args)=>{
   const r=update(...args), act=a.choreo?.action, now=performance.now();
   if(a.screen!=="battle"||d.end)return r;
   if(prev!==act){
     if(prev)d.phases.at(-1).end=now;
     if(act)d.phases.push({t:now,id:act.cast.casterUid,kind:act.cast.skillKind,hits:act.hits.length});
     prev=act;
   }
   const ph=d.phases.at(-1);
   if(act && act.phase==="recovery" && !ph.contact)ph.contact=now;
   if(act && a.choreo.sealedAt!=null && !ph.seal)ph.seal=now;
   if(now>lastHeap+500){
     d.heaps.push([now,performance.memory?.usedJSHeapSize,a.gl.artworkBytes,a.gl.textures.size,a.presentation.numbers.size]);
     lastHeap=now;
   }
   return r;
 };
 const call=a.presentation.callout.bind(a.presentation);
 a.presentation.callout=(layer,c,...args)=>{
   d.signals.push([performance.now(),c.targetUid,c.cls,c.text]);
   return call(layer,c,...args);
 };
}"""
METRICS = """()=>{const g=__MYTHBORNE__.gl; return {...firstVisit,
  assets:performance.getEntriesByType("resource").map(e=>[e.name.split("/").pop(),e.startTime,e.responseEnd,e.encodedBodySize]),
  gpu:g.gpuRenderer, build:document.querySelector("script[src]").src.split("/").pop(),
  perf:g.getPerfSnapshot(), glError:g.gl.getError()}}"""


def trial(p, url, mode, mobile):
    p.add_init_script('('+INIT+')()')
    if mode=='trace':
        p.add_init_script('addEventListener("DOMContentLoaded",'+OBSERVE+')')
    speed = 1 if 'normal' in mode else 2
    fight = mode.startswith(('fight','profile'))
    p.goto(url,wait_until='domcontentloaded')
    p.wait_for_function('firstVisit.ready>0')
    p.evaluate('window.a=__MYTHBORNE__; true')
    def click(sel):
        el=p.locator(sel+':visible').first
        (el.tap if mobile else el.click)()
    def navigate(name):
        click('[data-nav='+name+']')
        p.wait_for_function('n=>firstVisit.views[n]',arg=name)
    if mode in ('visit','trace','immediate'):
        if mode!='immediate': p.wait_for_timeout(2400)
        click('[data-open-modal=settings]')
        p.wait_for_function('firstVisit.views.settings')
        p.wait_for_timeout(300)
        click('[data-close-modal]')
        for name in ['roster','treasures','packs','campaign']:
            navigate(name)
            p.wait_for_timeout(320)
        p.wait_for_function('firstVisit.battle && firstVisit.chunks')
    elif fight:
        click('[data-open-modal=settings]')
        click('[data-manage]')
        assert '空白存档' in p.locator('.profile').nth(1).inner_text()
        with p.expect_file_chooser() as chooser: click('[data-import="1"]')
        chooser.value.set_files('docs/Mythborne-V5-Endgame.json')
        click('[data-accept]')
        p.wait_for_function('a.save.slotIndex===1')
        navigate('campaign')
        p.wait_for_function('a.gl.battleAssetsLoaded && a.battleMod && a.settlementMod')
        p.evaluate('s=>{a.settings.battleSpeed=s; a.battleAutoPlay=true}',speed)
        profile = mode.startswith('profile')
        p.evaluate(PROBE,dict(stress='stress' in mode,profile=profile))
        p.evaluate('v=>{results.profile=v}',profile)
        p.evaluate(EXTRA)
        click('#btn-launch-battle')
        p.wait_for_function('results.end>0',timeout=145000)
    else:
        navigate('campaign')
        p.evaluate("""()=>{
           const fn=a.startBattle.bind(a);
           a.startBattle=stage=>{firstVisit.launch=performance.now();return fn(stage,3201)};
           const tick=a.loop.bind(a);
           a.loop=t=>{tick(t);if(!firstVisit.entry&&a.screen==='battle') firstVisit.entry=performance.now()};
        }""")
        click('#btn-launch-battle')
        p.wait_for_function('firstVisit.entry>0')
        p.wait_for_timeout(1000)
    result=p.evaluate(METRICS)
    if fight:result['fight']=p.evaluate('results')
    return result


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder')
    parser.add_argument('builds',nargs='+',help='tag=web_directory')
    parser.add_argument('--cases',default='visit,immediate,rush')
    parser.add_argument('--widths',default='390,1440')
    parser.add_argument('--repeat',type=int,default=1)
    parser.add_argument('--cpu',type=int)
    args=parser.parse_args()
    if args.repeat<1 or any(mode not in {'visit','immediate','trace','rush','fight','fight-stress',
                                       'profile-stress','fight-normal','fight-normal-stress'} for mode in args.cases.split(',')):
        parser.error('Use a positive repeat count and valid cases')
    dest=ROOT/args.folder
    dest.mkdir(exist_ok=True,parents=True)
    with sync_playwright() as pw:
        for i in range(args.repeat):
            for w in map(int,args.widths.split(',')):
                for mode in args.cases.split(','):
                    cpu=args.cpu or (4 if w<1000 and mode!='rush' and not mode.startswith('profile') else 1)
                    for item in args.builds[::(-1 if i%2 else 1)]:
                        tag,path=item.split('=',1)
                        output=dest/f'{tag}-{w}-{mode}-{cpu}-{i}.json'
                        if output.exists():
                            prev=json.loads(output.read_text(encoding='utf8'))
                            assert not prev['errors'] and not prev['glError'] and prev['perf']['qualityTier']=='high'
                            if 'fight' in prev:
                                assert not prev['fight']['glError'] and prev['fight']['result'][0]=='player'
                            continue
                        with local_web(Path(path).resolve()) as url:
                            b=pw.chromium.launch(channel='chrome',args=['--enable-webgl','--ignore-gpu-blocklist','--enable-precise-memory-info'])
                            mobile=w<1000
                            ctx=b.new_context(viewport={'width':w,'height':VIEWS[w]},has_touch=mobile,is_mobile=mobile,
                                              device_scale_factor=2 if mobile else 1,locale='zh-CN')
                            p=ctx.new_page()
                            errors=[]
                            p.on('pageerror',lambda e:errors.append(str(e)))
                            p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
                            p.on('console',lambda m:errors.append(m.text[:170]) if m.type=='error' else None)
                            if cpu>1:ctx.new_cdp_session(p).send('Emulation.setCPUThrottlingRate',dict(rate=cpu))
                            d=trial(p,url,mode,mobile)
                            d.update(version=b.version,cpu=cpu,width=w,mode=mode,errors=errors,id=tag)
                            output.write_text(json.dumps(d,ensure_ascii=False),encoding='utf8')
                            f=d.get('fight')
                            frames=[dt for t,dt,*_ in (f or d)['frames'] if t>=(f or d).get('enter',d['ready']) and (f or t<d['ready']+2200)]
                            print(output.name,round(d['ready']),round(max(frames)),sum(x>33.4 for x in frames),
                                  [round(x[2]) for x in d['views'].values()],round(d.get('entry',0)-d.get('launch',0)),
                                  f and f['result'],errors,flush=True)
                            b.close()
                            assert not errors and not d['glError'] and d['perf']['qualityTier']=='high'
                            if f:assert not f['glError'] and f['result'][0]=='player'

if __name__=='__main__':main()
