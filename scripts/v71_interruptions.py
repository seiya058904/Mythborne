"""Rehearse interrupted boot, data saver, decoder fallback, and rotation mid-wave."""
import json
import sys
from pathlib import Path
from v3_film import local_web, sync_playwright

BOOT = """()=>{
    window.hadLoss=false;
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(...args){
      const ctx=get.apply(this,args);
      if(args[0]==='webgl2' && this.id==='stage-canvas' && !hadLoss){
        window.hadLoss=true;
        const ext=ctx.getExtension('WEBGL_lose_context');
        this.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),320),{once:true});
        setTimeout(()=>ext.loseContext(),0);
      }
      return ctx;
    }
}"""
CHECK = """()=>({ready:a.gl.isReady(),gl:a.gl.gl.getError(),screen:a.screen,draws:a.gl.frameCount,
     roster:Object.keys(a.save.roster).length,battles:a.save.totalBattles})"""
LIMITED = """()=>{
    Object.defineProperty(navigator,'connection',{value:{saveData:true}});
    window.createImageBitmap=undefined;
}"""

def run(web,out):
    assert not out.exists()
    data={}
    with local_web(web.resolve()) as url, sync_playwright() as pw:
        b=pw.chromium.launch(channel='chrome',args=['--enable-webgl','--ignore-gpu-blocklist'])
        for mode in ('boot','limited','turn'):
            p=b.new_page(viewport=dict(width=390,height=844),has_touch=True,is_mobile=True,locale='zh-CN')
            p.set_default_timeout(35000)
            errors=[]
            p.on('pageerror',lambda e: errors.append(str(e)))
            p.on('console',lambda m:errors.append(m.text[:180]) if m.type=='error' else None)
            p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
            if mode!='turn':p.add_init_script('('+(BOOT if mode=='boot' else LIMITED)+')()')
            p.add_init_script("localStorage.setItem('mythborne_settings_v1',JSON.stringify({battleSpeed:1,autoPlayCards:false}))")
            p.goto(url,wait_until='domcontentloaded')
            p.wait_for_function('window.__MYTHBORNE__?.gl?.isReady() && !document.querySelector("#opening").open')
            p.evaluate('window.a=__MYTHBORNE__; true')
            p.wait_for_function('a.gl.frameCount>1')
            def tap(sel):p.locator(sel+':visible').first.tap()
            d=data[mode]=dict(before=p.evaluate(CHECK),errors=errors)
            if mode=='boot':
                assert p.evaluate('hadLoss && a.gl.generation===1')
            elif mode=='limited':
                p.wait_for_timeout(800)
                assert p.evaluate('!a.battleMod && !a.gl.battleAssetsLoaded && !a.gl.battleAssetsPromise')
                tap('[data-nav=packs]')
                p.wait_for_function('a.screen==="packs" && a.packSession!==null')
            else:
                tap('[data-open-modal=settings]')
                tap('[data-manage]')
                assert '空白存档' in p.locator('.profile').nth(1).inner_text()
                with p.expect_file_chooser() as chooser:tap('[data-import="1"]')
                chooser.value.set_files('docs/Mythborne-V5-Endgame.json')
                tap('[data-accept]')
                p.wait_for_function('a.save.slotIndex===1')
            tap('[data-nav=campaign]')
            p.wait_for_function('a.screen==="campaign"')
            p.evaluate("""()=>{
              const start=a.startBattle.bind(a);
              a.startBattle=stage=>start(stage,3201);
              a.battleAutoPlay=false
            }""")
            tap('#btn-launch-battle')
            p.wait_for_function("a.screen==='battle'&&!a.arrival.active&&!a.choreo.isBusy()")
            if mode=='turn':
                p.evaluate("""()=>{for(const u of a.battleState.units)if(u.team==='player'){
                   u.rage=100;u.plannedAction='ultimate';
                }}""")
                tap('#btn-execute-arena')
                p.wait_for_function("a.choreo.action?.volley && a.choreo.action.phase==='recovery' && a.choreo.waveText.size>0")
                d['pending']=p.evaluate('a.choreo.waveText.size')
                p.set_viewport_size(dict(width=844,height=390))
                p.wait_for_function('a.presentation.layout.width===844 && a.choreo.waveText.size===0')
                p.wait_for_timeout(510)
                d['receipts']=p.evaluate("""()=>[...document.querySelectorAll('[data-pair="sum"]')].map(n=>{
                   const r=n.querySelector('b').getBoundingClientRect();
                   return [n.dataset.target,r.x,r.y,r.right,r.bottom]
                })""")
                p.screenshot(path=out.with_suffix('.jpg'))
                assert len(set(r[0] for r in d['receipts']))==6
                assert all(x>=-1 and y>=-1 and u<=845 and v<=391 for _,x,y,u,v in d['receipts'])
            d['after']=p.evaluate(CHECK)
            print(mode,d,flush=True)
            assert not errors and d['after']['gl']==0 and d['after']['ready']
            p.close()
        b.close()
    out.write_text(json.dumps(data,indent=2,ensure_ascii=False),encoding='utf8')

if __name__=='__main__':run(Path(sys.argv[1]),Path(sys.argv[2]))
