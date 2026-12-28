"""Fixed-time WebGL readback only. Never use this run to estimate frame rates."""
import base64
import json
import sys
import time
from pathlib import Path
from playwright.sync_api import sync_playwright
from v3_film import local_web

# Exercise the production renderer at identical inputs, independent of display cadence.
DRAW = """async () => {
 const a=__MYTHBORNE__,g=a.gl,gl=g.gl;
 a.loop=()=>{};
 const results={};
 const capture=name=>{
   const image=g.canvas.toDataURL();
   if(gl.getError()!==gl.NO_ERROR)throw Error(name);
   results[name]=image.split(',')[1];
 };
 g.beginScenePass();
 g.drawSanctum(2.32,.2,.35);
 g.drawPostProcess([],[.5,.5],0,0,[1,1,1]);
 capture('title');
 const stage=a.campaign.current(a.save);
 await g.prepareRealm?.(stage.scene);
 const previous=a.battleState;
 a.startBattle(stage,3201);
 const deadline=performance.now()+18000;
 while(!a.battleState || a.battleState===previous || !a.arrival) {
   if(performance.now()>deadline)throw Error('battle entry timeout');
   await new Promise(resolve=>setTimeout(resolve,25));
 }
 a.arrival.finish();
 a.time=3.45; a.portraitTime=2.65;
 a.normPtrX=.18; a.normPtrY=.24;
 a.fx.clear();
 const s=a.battleState;
 for(const scene of ['east_sea','flame_mountain','heaven_gate','sword_array','primordial_chaos']){
   await g.prepareRealm?.(scene);
   s.scene=scene;
   a.fx.sky=()=>({tone:[.45,.57,.98],weight:.74,time:1.2,aspect:g.width/g.height,
    grade:.7,mode:2,reflection:.66,startX:.2,startY:.45,endX:.74,endY:.25,windup:.9,launch:.72,impact:.65,finish:.15});
   a.renderWebGL();capture(scene);
 }
 await Promise.all([...a.presentation.brushes.values()].map(img=>img.decode()));
 const id='pangu_awakened';
 a.renderWebGL();
 g.openPainting('genesis-sky',0,true,g.width<g.height,.3,.89);
 g.paintStudy(id,a.presentation.getStudy(id),{x:g.width*.45,y:g.height*.5},
   Math.min(g.width,g.height)*.88,.1,.98,.4,.51,.4,[.47,.25,.64,.52]);
 capture('oath');
 a.renderWebGL();
 const clips=Object.keys(g.fxClips);
 g.drawFxClips(Array.from({length:80},(_,i)=>({clipId:clips[i%clips.length],frameIndex:i%3,
   x:(i%10+.5)*g.width/10,y:(Math.floor(i/10)+.5)*g.height/8,w:127,h:127,
   rot:i*.24,tint:[.92,.83,1,.8],additive:i%4===1})));
 capture('clips');
 document.querySelectorAll('.hand-card canvas.hc-illustration').forEach((c,i)=>{
   results['hand-'+i]=c.toDataURL().split(',')[1];
 });
 return results;
}"""

def sample(web, folder, w, h):
    with local_web(web.resolve()) as host,sync_playwright() as pw:
        b=pw.chromium.launch(channel='chrome',args=['--enable-webgl','--ignore-gpu-blocklist'])
        p=b.new_page(viewport={'width':w,'height':h})
        p.add_init_script("""localStorage.setItem('mythborne_settings_v1','{"quality":"high"}')""")
        p.goto(host)
        # The offline package forbids eval. Playwright's string predicate
        # uses it, so poll the page directly without relaxing the policy.
        def ready(condition, timeout=30000):
            end = time.monotonic() + timeout / 1000
            while not p.evaluate('()=>!!('+condition+')'):
                if time.monotonic() > end:
                    raise TimeoutError(condition)
                p.wait_for_timeout(60)
        ready('window.__MYTHBORNE__?.gl?.isReady()')
        def click(sel):
            p.locator(sel+':visible').first.click()
        click('[data-open-modal=settings]')
        click('[data-manage]')
        assert '空白存档' in p.locator('.profile').nth(1).inner_text()
        with p.expect_file_chooser() as chooser:
            click('[data-import="1"]')
        chooser.value.set_files('docs/Mythborne-V5-Endgame.json')
        click('[data-accept]')
        ready('__MYTHBORNE__.save.slotIndex===1')
        click('[data-nav=campaign]')
        p.wait_for_selector('#btn-launch-battle:visible')
        ready('''__MYTHBORNE__.gl.battleAssetsLoaded && !!__MYTHBORNE__.battleMod &&
            !!__MYTHBORNE__.settlementMod && __MYTHBORNE__.presentation.studies.has("ui/oaths/pangu_awakened.webp")''',timeout=60000)
        images=p.evaluate(DRAW)
        for k,v in images.items():
            (folder/f'{w}-{k}.png').write_bytes(base64.b64decode(v))
        b.close()

if __name__=='__main__':
    from PIL import Image,ImageChops,ImageStat
    root=Path('output/playwright/refine')/sys.argv[3]
    for version,web in zip(('base','new'),sys.argv[1:3]):
        dest=root/version
        dest.mkdir(parents=True,exist_ok=False)
        for w,h in [(1440,810),(390,844)]:
            sample(Path(web),dest,w,h)
    stats,hand={},{}
    for f in (root/'base').glob('*.png'):
        if '-hand-' in f.name:
            a,b=[Image.open(d/f.name).convert('RGBA') for d in [f.parent,root/'new']]
            assert a.size==b.size
            diff=ImageStat.Stat(ImageChops.difference(a,b))
            hand[f.name]=dict(size=a.size,mae=sum(diff.mean)/4)
            continue
        a,b=[Image.open(d/f.name).convert('RGB') for d in [f.parent,root/'new']]
        diff=ImageChops.difference(a,b)
        stats[f.name]=[sum(any(px) for px in diff.get_flattened_data()),max(v for _,v in diff.getextrema())]
    print(stats)
    (root/'summary.json').write_text(json.dumps(stats))
    print(hand)
    (root/'hands.json').write_text(json.dumps(hand))
    assert all(any(k.startswith(w+'-') for k in hand) for w in ('1440','390'))
    assert len(stats)==16 and all(v==[0,0] for v in stats.values())
