"""Local-only Chrome recordings for the V7 work log. Use a clean, empty slot."""
from pathlib import Path
import argparse, json
from v3_film import local_web, sync_playwright, analyze, CODECS, ROOT

def record(b, origin, out, tall, duration, seed, six=False, home=False, foil=False):
    w,h,scale = (390,844,2) if tall else (1440,810,1)
    out.mkdir(exist_ok=False, parents=True)
    c = b.new_context(viewport=dict(width=w,height=h), device_scale_factor=scale,
                      has_touch=tall, is_mobile=tall, locale='zh-CN', service_workers='block')
    c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
    p = c.new_page()
    errors = []
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(f'{r.status} {r.url}') if r.status>=400 else None)
    p.set_default_timeout(30000)
    def click(q):
        el=p.locator(q+':visible').first
        (el.tap if tall else el.click)()
    def ready():
        p.wait_for_function("window.__MYTHBORNE__?.gl?.isReady() && !document.querySelector('#opening')?.open")
        p.evaluate("window.a=window.__MYTHBORNE__;true")
    p.goto(origin,wait_until='domcontentloaded')
    ready()
    p.wait_for_timeout(1350)
    p.screenshot(path=out/'home.png')
    init=(ROOT/'scripts/v3_film_capture.js').read_text(encoding='utf8')
    capture=dict(seed=seed,stage='endless-20',width=w*scale,height=h*scale,fps=60,
                 codec=CODECS['mp4'],bitrate=12_000_000,probe=False)
    click('[data-open-modal=settings]')
    if home or foil:
        click('[data-close-modal]')
        if foil:
            click('[data-nav=treasures]')
            p.locator('[data-candidate=fantian_yin]').first.wait_for()
        assert p.evaluate(init,capture)['supported']
        p.wait_for_function("a.sound.getBgmMode()==='audio' && a.sound.ctx?.state==='running'")
        p.evaluate("() => film.acquire()")
        p.evaluate("() => film.prime()")
        p.evaluate("() => film.start()")
        samples = {}
        def corners(key):
            box=p.locator('#showpiece-slot').bounding_box()
            samples[key]=[]
            for x,y in ((.5,.5),(.24,.25),(.76,.25),(.76,.75),(.24,.75),(.52,.51)):
                p.mouse.move(box['x']+box['width']*x,box['y']+box['height']*y,steps=19)
                p.wait_for_timeout(165)
                samples[key].append(p.evaluate('[a.inspectTiltX,a.inspectTiltY,a.foilLight]'))
            p.mouse.move(4,4,steps=5)
            p.wait_for_timeout(575)
            samples[key].append(p.evaluate('[a.inspectTiltX,a.inspectTiltY,a.foilLight]'))
            assert min(v[0] for v in samples[key])<-.08 and max(v[1] for v in samples[key])>.065 and samples[key][-1][-1]<.06, samples
        if foil:
            for tid in ['fantian_yin','xuanyuan_sword','pangu_banner','kaiti_axe']:
                click('[data-candidate='+tid+']')
                p.wait_for_timeout(544)
                corners(tid)
        else:
            if not tall: corners('home')
            p.wait_for_timeout(900)
            for button in ('next','next','previous'):
                click('[data-show='+button+']')
                p.wait_for_timeout(2020)
        with p.expect_download(timeout=60000) as dl:
            log=p.evaluate("() => film.finish()")
        assert dl.value.url.startswith('blob:'+origin+'/') and dl.value.suggested_filename=='master.mp4'
        dl.value.save_as(out/'master.mp4')
        log['foil']=samples
        log['errors'].extend(errors)
        (out/'timeline.json').write_text(json.dumps(log,ensure_ascii=False),encoding='utf8')
        print(out,log['duration'],log['errors'],flush=True)
        c.close()
        assert not log['errors']
        return
    click('[data-manage]')
    assert '空白存档' in p.locator('.profile').nth(1).inner_text()
    with p.expect_file_chooser() as f:
        click('[data-import="1"]')
    rehearsal=ROOT/'docs/Mythborne-V5-Endgame.json'
    if six:
        # Only change the six occupied slots. Each is a real, already-owned
        # hero. No health, rage, progression, cards or enemy stats are edited.
        data=json.loads(rehearsal.read_text(encoding='utf8'))
        data['formation']=['sha_wujing','pangu','zhu_bajie','nuwa','guanyin','laojun']
        assert all(d in data['roster'] for d in data['formation'])
        rehearsal=out/'formation.json'
        rehearsal.write_text(json.dumps(data,ensure_ascii=False),encoding='utf8')
    f.value.set_files(rehearsal)
    click('[data-accept]')
    p.wait_for_function("a.save.slotIndex===1")
    ready()
    info=p.evaluate(init,capture)
    assert info['supported']
    click('[data-nav=campaign]')
    p.wait_for_function("a.sound.getBgmMode()==='audio' && a.sound.buffers.size>=24 && !!a.sound.legends")
    p.wait_for_timeout(850)
    p.screenshot(path=out/'formation.png')
    assert len(c.pages)==1 and p.url==origin+'/'
    print(out,p.evaluate("() => film.acquire()")['capture'],flush=True)
    p.evaluate("""() => {
      const s=a.sound, meter=s.ctx.createAnalyser(), wave=new Float32Array(meter.fftSize);
      s.bgmGain.connect(meter); window.monitor=[]; window.sweep=[];
      let prev=0;
      function sample(){
        const now=s.ctx.currentTime;
        const a0=a.fx.actionFrame?.action;
        if(a0?.volley && a0.cast.deityId==='pangu' && a0.phase==='recovery'){
          const age=+(a0.time-a0.contactAt).toFixed(4);
          const labels=new Set([...document.querySelectorAll('.float-text[data-stroke]')]
            .filter(n=>+n.style.opacity>0).map(n=>n.dataset.target));
          if(!sweep.length || sweep.at(-1)[0]!==age)
            sweep.push([age,...a0.waveOrder.map(id=>{
              const plate=a.presentationSnap?.units.get(id);
              const el=a.battleUnitDomMap.get(id);
              const bar=el?.querySelector('.bu-hp-fill');
              const scale=bar?new DOMMatrixReadOnly(getComputedStyle(bar).transform).a:null;
              const echo=el?.querySelector('.bu-echo');
              const tail=echo?.style.transform?new DOMMatrixReadOnly(getComputedStyle(echo).transform).a:scale;
              return [id,plate?.hp,labels.has(id),a.battleVisuals.get(id)?.dissolve,scale,a.battleVisuals.get(id)?.hitFlash,tail];
            })]);
        }
        if(now-prev>.04&&a.screen==='battle'){
          const ac=a.fx.actionFrame?.action;
          meter.getFloatTimeDomainData(wave);
          monitor.push([now,s.bgmDuckGain.gain.value,s.distanceFilter?.frequency.value,ac?.cast.deityId,ac?.cast.skillKind,Math.sqrt(wave.reduce((u,x)=>u+x*x,0)/wave.length)]);
          prev=now;
        }
        requestAnimationFrame(sample)
      }
      sample()
    }""")
    p.wait_for_timeout(900)
    p.evaluate("() => film.prime()")
    p.evaluate("() => film.start()")
    p.wait_for_timeout(350)
    click('#btn-launch-battle')
    if not tall: p.mouse.move(1,1)
    if duration:
        p.wait_for_timeout(1000*duration)
    else:
        p.wait_for_function("!!a.battleResult",timeout=340000)
        p.wait_for_timeout(2400)
    with p.expect_download(timeout=60000) as dl:
        log=p.evaluate("() => film.finish()")
    file=dl.value
    assert file.url.startswith('blob:'+origin+'/') and file.suggested_filename=='master.mp4'
    file.save_as(out/'master.mp4')
    log.update(browser=b.version,monitor=p.evaluate("monitor"),sweep=p.evaluate("sweep"),seed=seed,title=p.title(),
               formation=p.evaluate('a.save.formation'))
    log['errors'].extend(errors)
    (out/'timeline.json').write_text(json.dumps(log,ensure_ascii=False),encoding='utf8')
    c.close()
    summary=analyze(out/'master.mp4',log)
    (out/'summary.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2),encoding='utf8')
    print(out,summary['battle'],summary['sound'],summary['video'],summary['errors'],flush=True)
    assert not summary['errors'] and not log['battle']['glError']
    assert duration or log['battle']['settled']

if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('web',type=Path)
    cli.add_argument('out',type=Path)
    cli.add_argument('--seconds',type=float,default=0)
    cli.add_argument('--seed',type=int,default=3201)
    cli.add_argument('--six',action='store_true',help='Use the defensive party for a six-target attack')
    cli.add_argument('--home',action='store_true',help='Capture the opening carousel in a fresh slot')
    cli.add_argument('--foil',action='store_true',help='Mouse inspection of all four treasure tiers')
    cli.add_argument('--layout',choices=['wide','tall','both'],default='both')
    opt=cli.parse_args()
    with local_web(opt.web.resolve()) as origin, sync_playwright() as pw:
        b=pw.chromium.launch(channel='chrome',args=['--enable-webgl','--ignore-gpu-blocklist','--auto-accept-this-tab-capture'])
        try:
            for d in ['wide','tall']:
                if opt.layout in [d,'both'] and not (opt.foil and d=='tall'):
                    record(b,origin,opt.out/d,d=='tall',opt.seconds,opt.seed,opt.six,opt.home,opt.foil)
        finally:
            b.close()
