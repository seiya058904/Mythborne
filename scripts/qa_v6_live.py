"""Compare actual turn, reward, HP, shield, control and card outcomes across
live playback modes in a Vite build. Each run gets a new Chrome profile.
Run at the project root. The only overridden input is the combat seed.
"""
import argparse
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
from v3_film import local_web

MONITOR = """seed => {
 const a = window.__MYTHBORNE__;
 const start=a.startBattle.bind(a);
 a.startBattle=s=>start(s,seed);
 window.report={uploaded:[],raf:[],cpu:[],actions:[],long:[],end:null,hits:[],layout:[],build:document.querySelector('script[src]').src.split('/').at(-1)};
 let prev=0,previous;
 const obs=new PerformanceObserver(events=>events.getEntries().forEach(e=>{
   if(report.start&&!report.end)report.long.push([e.startTime-report.start,e.duration]);
 }));
 obs.observe({entryTypes:['longtask']});
 const loop=a.loop.bind(a);
 a.loop=now=>{
   if(a.screen!=='battle'||!a.battleState||report.end)return loop(now);
   const t=performance.now();
   if(prev)report.raf.push(now-prev);
   else {
     report.start=t;
     report.enemies=a.battleState.units.filter(u=>u.team==='enemy').map(u=>[u.deityId,u.slot,u.maxHp]);
     report.stage=a.battleState.stageId;
   }
   prev=now;
   let curr=a.fx.actionFrame?.action;
   if(curr&&curr!==previous)report.actions.push([curr.cast.deityId,curr.cast.skillKind,now-report.start]);
   previous=curr;
   if(curr&&curr.phase!=='approach'&&curr.time===curr.contactAt&&
     !report.hits.some(h=>h[0]===report.actions.length&&h[1]===curr.index))
       report.hits.push([report.actions.length,curr.index,now-report.start]);
   const r=loop(now);report.cpu.push(performance.now()-t);
   if(report.uploaded.at(-1)?.[1]!==a.gl.uploads)report.uploaded.push([report.raf.length,a.gl.uploads,a.gl.artworkBytes]);
   if(a.battleResult&&!report.end){
     report.end=performance.now();
     report.layout=[a.gl.qualityTier,a.gl.fboW,a.gl.fboH,a.settings.battleSpeed,a.battleResult.winner,a.battleResult.rounds,a.gl.gl.getError()];
     report.result=a.battleResult;
   }
   return r;
 };
}"""

def play(browser, origin, folder, size, speed, reduced, seed, shots):
    folder.mkdir(exist_ok=True,parents=True)
    w,h=map(int,size.split('x'))
    context=browser.new_context(viewport=dict(width=w,height=h),has_touch=w<600)
    p=context.new_page()
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text[:500]) if m.type=='error' else None)
    p.on('response',lambda r:errors.append(f'{r.status} {r.url}') if r.status>=400 else None)
    p.set_default_timeout(32000)

    def ready():
        p.wait_for_function("window.__MYTHBORNE__?.gl?.isReady() && !document.querySelector('#opening')?.open")
        p.evaluate("window.a=window.__MYTHBORNE__;true")

    def click(q):
        b=p.locator(q+':visible').first
        (b.tap if w<600 else b.click)()

    try:
        p.goto(origin,wait_until='domcontentloaded')
        ready()
        assert p.evaluate('[a.settings.battleSpeed,a.settings.autoPlayCards]')==[1,True]
        click('[data-open-modal=settings]')
        click('[data-manage]')
        assert '空白存档' in p.locator('.profile').nth(1).inner_text()
        with p.expect_file_chooser() as f:
            click('[data-import="1"]')
        f.value.set_files('docs/Mythborne-V5-Endgame.json')
        click('[data-accept]')
        p.wait_for_function("a.save.slotIndex===1")
        original=p.evaluate("({version:a.save.version,team:a.save.formation,rounds:a.save.totalBattles,floor:a.save.endlessFloor})")
        click('[data-open-modal=settings]')
        # Compact settings show one pane at a time. Reduced motion lives with quality.
        tabbed=p.locator('[data-pref-pane=picture]').is_visible()
        if tabbed:
            click('[data-pref-pane=picture]')
        click('[data-set-qual=high]')
        if p.evaluate('a.settings.reducedMotion')!=reduced:
            click('#set-reduced')
        if tabbed:
            click('[data-pref-pane=war]')
        click('[data-pref-speed="%s"]'%speed)
        click('[data-close-modal]')
        assert p.evaluate('[a.settings.quality,a.settings.battleSpeed,a.settings.reducedMotion]')==['high',speed,reduced]
        click('[data-nav=campaign]')
        p.wait_for_function("a.sound.getBgmMode()==='audio' && a.sound.buffers.size>=24 && !!a.sound.legends")
        p.wait_for_timeout(950)
        p.screenshot(path=str(folder/'camp.jpg'),quality=92)
        p.evaluate(MONITOR,seed)
        click('#btn-launch-battle')
        if shots:
            for n in range(40):
                p.wait_for_timeout(950)
                if p.evaluate('!!report.end'): break
                p.screenshot(path=str(folder/('%02d.jpg'%n)),quality=93)
        p.wait_for_function("!!report.end",timeout=440000)
        data=p.evaluate("report")
        print('battle ms',round(data['end']-data['start']),flush=True)
        data["perf"]=p.evaluate("a.gl.getPerfSnapshot()")
        data["reduced"]=reduced
        data["original"]=original
        data["seed"]=seed
        data["errors"]=errors
        p.wait_for_timeout(800)
        p.screenshot(path=str(folder/'result.jpg'),quality=94)
        p.reload(wait_until='domcontentloaded')
        ready()
        data["reload"]=p.evaluate("({version:a.save.version,team:a.save.formation,rounds:a.save.totalBattles,floor:a.save.endlessFloor,slot:a.save.slotIndex})")
        (folder/'report.json').write_text(json.dumps(data,ensure_ascii=False),encoding='utf8')
        print(size,speed,'reduced' if reduced else 'motion',data['stage'],data['layout'],len(data['actions']),
              data['perf'].get('peakTextureMiB'),errors,flush=True)
        for col in ['raf','cpu']:
            q=sorted(data[col])
            print(col,len(q),[round(q[min(len(q)-1,int(len(q)*k))],2) for k in [.5,.95,.99,.999,1]],len(data['long']),flush=True)
        assert data['stage']=='endless-20' and len(data['enemies'])==6
        assert not errors and data['layout'][-1]==0
        assert data['reload']==dict(original,slot=1,rounds=original['rounds']+1,
                                    floor=original['floor']+int(data['result']['winner']=='player'))
        return data['result']
    except Exception:
        p.screenshot(path=str(folder/'failure.jpg'),quality=95)
        print(errors[:5])
        raise
    finally:
        context.close()

if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('web',type=Path)
    cli.add_argument('out',type=Path)
    cli.add_argument('--cases',default='1366x768@1,390x844@2,1366x768@3,390x844@1r')
    cli.add_argument('--shots',action='store_true')
    cli.add_argument('--seed',default=3201,type=int)
    args=cli.parse_args()
    with local_web(args.web.resolve()) as url, sync_playwright() as pw:
        b=pw.chromium.launch(channel='chrome',args=['--enable-webgl','--ignore-gpu-blocklist'])
        try:
            first=None
            for case in args.cases.split(','):
                size,tag=case.split('@')
                result=play(b,url,args.out/case.replace('@','-'),size,int(tag[0]),tag.endswith('r'),args.seed,args.shots)
                if first is None:
                    first=result
                assert result==first,case+' report divergence'
            print('Matching settlement, reward and persisted progress',args.cases)
        finally:
            b.close()
