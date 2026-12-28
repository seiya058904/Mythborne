"""Paired real-time, high quality Chrome playthroughs. No tracing or forced GC.

python scripts/flagship_battle.py OLD NEW OUT --cases chain,auto --repeat 4
chain and profile force six player ultimates ONCE in the first round.
auto plays a normal, unmodified 1x battle to settlement. Only the separate
profile case wraps WebGL and samples GPU time. Never pool it with chain.
"""
import json
from statistics import mean, median

from flagship_trials import metrics, paired
from v71_metrics import stats

# Capture both time between actual JS frame starts (compatible with v72_six)
# and the RAF timestamp deltas the game sees. No loop replacement outside
# the sampled interval. Action timestamps refer to the frame that showed it.
PROBE = """mode=>{
 const a=window.__MYTHBORNE__, g=a.gl, gl=g.gl;
 const d=window.sessionTrial={frames:[],actions:[],gpu:[],calls:{},long:[],heaps:[],visibility:[]};
 const rehearsal=mode!=='auto', profile=mode==='profile';
 if(a.settings.quality!=='high'||a.settings.battleSpeed!==(rehearsal?2:1)||
    a.battleAutoPlay===rehearsal||a.settings.skipUltCutscene||a.settings.reducedMotion)
   throw Error('Playback options do not match the trial');
 const ext=profile&&gl.getExtension('EXT_disjoint_timer_query_webgl2');
 const begin=a.startBattle.bind(a);
 a.startBattle=stage=>{d.press??=performance.now();return begin(stage,3201)};
 if(rehearsal){
   const execute=a.handleExecuteArena.bind(a);
   a.handleExecuteArena=()=>{
     a.handleExecuteArena=execute;
     if(a.battleState.round!==1)throw Error('unexpected round');
     for(const u of a.battleState.units)if(u.team==='player'){
       u.rage=100; u.plannedAction='ultimate';
     }
     d.execute=performance.now();
     return execute();
   };
 }
 if(PerformanceObserver.supportedEntryTypes.includes('long-animation-frame'))
   new PerformanceObserver(l=>l.getEntries().forEach(e=>d.long.push([
     e.startTime,e.duration,e.renderStart,e.styleAndLayoutStart,e.blockingDuration
   ]))).observe({type:'long-animation-frame'});
 document.addEventListener('visibilitychange',()=>d.visibility.push([performance.now(),document.hidden]));
 let calls=0,draws=0,pending,prev,completed=0,last,lastRaf,nextHeap=0;
 if(profile) for(const k of ['useProgram','bindTexture','blendFunc','bindVertexArray','activeTexture',
   'uniform1i','uniform1f','uniform2f','uniform3fv','uniform4fv','uniform4f','enable','drawArrays',
   'drawArraysInstanced','bufferSubData','bindBuffer','bindFramebuffer','bufferData','uniform3f']){
   const fn=gl[k].bind(gl);
   gl[k]=(...args)=>{calls++;if(k.startsWith('draw'))draws++;d.calls[k]=(d.calls[k]||0)+1;return fn(...args)};
 }
 const tick=a.loop.bind(a);
 a.loop=t=>{
    const start=performance.now();
    let query=false;
    if(ext&&d.enter&&d.frames.length%17===0){
      if(pending&&gl.getQueryParameter(pending,gl.QUERY_RESULT_AVAILABLE)){
        const disjoint=gl.getParameter(ext.GPU_DISJOINT_EXT);
        if(!disjoint)d.gpu.push([d.queryAt,gl.getQueryParameter(pending,gl.QUERY_RESULT)/1e6]);
        else d.disjoint=(d.disjoint||0)+1;
        gl.deleteQuery(pending);pending=null;
      }
      if(!pending){
        pending=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,pending);
        d.queryAt=start;query=true;
      }
    }
    tick(t);
    if(query)gl.endQuery(ext.TIME_ELAPSED_EXT);
    const end=performance.now();
    if(!d.press)return;
    if(a.screen==='battle'&&!d.enter)d.enter=start;
    const b=a.choreo?.action;
    if(prev!==b){
      if(prev){
        const action=d.actions.at(-1);
        action.end=start;
        if(action.kind==='ultimate'&&action.id.startsWith('p_'))completed++;
      }
      if(b){
        const id=b.cast.casterUid,kind=b.cast.skillKind;
        d.actions.push({id,kind,t:start,hits:b.hits.length});
      }
      prev=b;
    }
    if(b&&b.phase==='recovery')d.actions.at(-1).contact??=start;
    const phase=a.choreo?.activeBanner?.casterUid?'banner':b?.phase||'idle';
    // Wall clock, frame interval, JS, RAF interval, stage, GL submits, tracked GL calls.
    d.frames.push([start,start-(last??d.press),end-start,t-(lastRaf??t),phase,draws,calls]);
    last=start;lastRaf=t;calls=draws=0;
    if(start>=nextHeap){
      d.heaps.push([start,performance.memory.usedJSHeapSize,g.textures.size,a.presentation.numbers.size]);
      nextHeap=start+500;
    }
    if(rehearsal ? completed>=6 : a.battleResult){
      d.end=end;
      a.loop=tick;
      if(pending)gl.deleteQuery(pending);
      const s=a.battleState;
      d.state=[a.battleResult?.winner,s.round,s.rngState,s.totalCardsPlayed,
         s.units.map(u=>[u.uid,u.hp,u.shield,u.rage])];
      d.perf=g.getPerfSnapshot();
      d.glError=gl.getError();
      d.pixels=[g.fboW,g.fboH];
    }
 };
}"""


def play(p, url, w, mode, session):
    opts=dict(quality='high',battleSpeed=1 if mode=='auto' else 2,autoPlayCards=mode=='auto',
              reducedMotion=False,skipUltCutscene=False)
    p.add_init_script("localStorage.setItem('mythborne_settings_v1',JSON.stringify("+json.dumps(opts)+"))")
    p.goto(url,wait_until='domcontentloaded')
    p.wait_for_function("window.__MYTHBORNE__?.gl?.isReady()&&!document.querySelector('#opening').open")

    def tap(sel):
        el=p.locator(sel+':visible').first
        (el.tap if w<1000 else el.click)()

    tap('[data-open-modal=settings]')
    tap('[data-manage]')
    assert '空白存档' in p.locator('.profile').nth(1).inner_text()
    with p.expect_file_chooser() as chooser:
        tap('[data-import="1"]')
    chooser.value.set_files('docs/Mythborne-V5-Endgame.json')
    tap('[data-accept]')
    p.wait_for_function('__MYTHBORNE__.save.slotIndex===1')
    tap('[data-nav=campaign]')
    p.wait_for_function("""()=>{const a=__MYTHBORNE__;
        return a.gl.battleAssetsLoaded && !!a.battleMod && !!a.settlementMod}""")
    p.evaluate(PROBE,mode)
    before=metrics(session)
    tap('#btn-launch-battle')
    if mode!='auto':
        p.wait_for_function("""()=>{const a=__MYTHBORNE__;
            return a.screen==='battle'&&!a.arrival.active&&!a.choreo.isBusy()}""")
        before=metrics(session)
        tap('#btn-execute-arena')
    p.wait_for_function('!!sessionTrial.end',timeout=180000)
    after=metrics(session)
    data=p.evaluate("""()=>({...sessionTrial,gpuName:__MYTHBORNE__.gl.gpuRenderer,
        build:document.querySelector('script[src]').src.split('/').pop()})""")
    data['threadMs']={key:(after[key]-before[key])*1000
        for key in ('ThreadTime','ScriptDuration','RecalcStyleDuration','LayoutDuration')}
    return data


def interval(r):
    if r['mode']=='auto':
        assert r['state'][0] in ('player','enemy','draw')
        return r['enter'],r['end']
    six=[a for a in r['actions'] if a['kind']=='ultimate' and a['id'].startswith('p_') and 'end' in a]
    assert len(six)==6 and six[0]['id'].endswith('leizhenzi')
    return six[0]['t'],six[-1]['end']


def summarize(d):
    assert not d['errors'] and not d['glError'] and not d['visibility'],d['errors']
    assert d['perf']['qualityTier']=='high'
    first,last=interval(d)
    frames=[r for r in d['frames'] if first<=r[0]<=last]
    dt=[r[1] for r in frames]
    raf=stats([r[3] for r in frames])
    js=stats([r[2] for r in frames])
    row=dict(**stats(dt),ms=last-first,raf95=raf['p95'],raf33=raf['over33'],raf50=raf['over50'],
             js95=js['p95'],js99=js['p99'],jsTime=sum(r[2] for r in frames),**d['threadMs'],
             longRate=1000*sum(t>33.4 for t in dt)/(last-first),
             heapMiB=max(s[1] for s in d['heaps'])/2**20,
             peakMiB=d['perf']['peakTextureMiB'])
    if d['mode']=='profile':
        row.update(draws=mean(r[5] for r in frames),calls=mean(r[6] for r in frames))
        gpu=[t for at,t in d['gpu'] if first<=at<=last]
        if gpu:
            row.update(gpu50=median(gpu),gpu95=stats(gpu)['p95'],queries=len(gpu))
    return row


def signature(d):
    actions=[(a['id'],a['kind'],a['hits']) for a in d['actions'] if 'end' in a]
    return d['state'],d['pixels'],actions,d['gpuName']


if __name__=='__main__':
    paired(__doc__,play,summarize,widths='390,844,1440',cases='chain',extra={'profile','auto'},
           keys=('ms','p95','p99','over33','over50','max','excess','js95','gpu95'),signature=signature)
