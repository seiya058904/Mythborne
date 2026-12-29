"""Local Chrome checks for asset failures, slow launches and WebGL recovery.

Usage: python scripts/flagship_stream.py WEB OUT [--baseline]
The baseline flag records known regressions without requiring fixes in V7.3.0.
"""
import argparse
import json
from pathlib import Path

from v3_film import local_web, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
INITIAL = """() => {
  Object.defineProperty(navigator, 'connection',{value:{saveData:true}});
  localStorage.setItem('mythborne_settings_v1',JSON.stringify({autoPlayCards:false,quality:'high'}));
}"""
DELAY_INDEX = """() => {
  const read=Response.prototype.json;
  Response.prototype.json=function(...args){
    if(!window.delayedIndex && this.url.endsWith('/cards_atlas.json')){
      window.delayedIndex=true;
      return new Promise((resolve,reject)=>{
        window.rejectIndex=()=>reject(new Error('Late index from the lost context'));
      });
    }
    return read.apply(this,args);
  };
}"""
STATE = """()=>({screen:a.screen, current:a.campaign?.current(a.save)?.id, stage:a.battleStage?.id,
  selected:a.save.formation, launched:a.battleState?.units.filter(x=>x.team==='player').map(x=>x.deityId),
  ready:g.battleAssetsLoaded, disabled:document.getElementById('btn-launch-battle')?.disabled,
  games:a.save.totalBattles, gl:g.gl.getError()})"""
RECOVER = """count=>{
  const canvas=g.canvas;
  window.rehearsal={losses:0,restores:0,ticks:0,unready:[]};
  const d=rehearsal;
  let ext;
  const lose=()=>{ext=g.gl.getExtension('WEBGL_lose_context');ext.loseContext()};
  const snap=()=>[a.choreo?.action?.time,a.battleTime,a.battleState?.rngState,a.save.totalBattles];
  const update=a.updateState.bind(a);
  a.updateState=(...args)=>{
    if (d.frozen && !d.finished) {
      d.ticks++;
      if (!g.isReady() || document.querySelector('#opening').open ||
          (a.screen==='battle' && (!g.battleAssetsLoaded||!g.hasRealm(a.battleStage.scene))))
        d.unready.push(snap());
    }
    return update(...args);
  };
  canvas.addEventListener('webglcontextlost',()=>{
    d.frozen??=snap();
    d.losses++;
    setTimeout(()=>ext.restoreContext(),220);
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    d.restores++;
    if (d.restores<count) setTimeout(lose,45);
  });
  const close=HTMLDialogElement.prototype.close;
  HTMLDialogElement.prototype.close=function(...args){
    if (this.id==='opening' && d.frozen && d.restores===count) {
      d.resumed=snap();
      d.finished=true;
    }
    return close.apply(this,args);
  };
  lose();
}"""
LINK_FAILURE = """async()=>{
  const gl=g.gl, pending=[], released=[];
  const link=gl.linkProgram, del=gl.deleteProgram, check=gl.getProgramParameter;
  gl.linkProgram=function(p){pending.push(p);return link.call(this,p)};
  gl.deleteProgram=function(p){released.push(p);return del.call(this,p)};
  gl.getProgramParameter=function(p,k){
    if(k===this.LINK_STATUS && p===pending[1]) return false;
    return check.call(this,p,k);
  };
  let failed=false;
  const id='flame_mountain';
  try { await g.prepareRealm(id); } catch { failed=true; }
  const installed=g.hasRealm(id);
  gl.getProgramParameter=check;
  await g.prepareRealm(id);
  const retried=g.hasRealm(id);
  await g.prepareRealm('heaven_gate');
  await g.prepareRealm('sword_array');
  await g.prepareRealm(id);
  return {failed, installed,retried,released:released.length,linked:pending.length,
    retained:g.realms.size,gl:g.gl.getError()};
}"""


def click(page, selector):
    page.locator(selector+':visible').first.click()


def import_endgame(p):
    click(p,'[data-open-modal=settings]')
    click(p,'[data-manage]')
    assert '空白存档' in p.locator('.profile').nth(1).inner_text()
    with p.expect_file_chooser() as chooser:
        click(p,'[data-import="1"]')
    chooser.value.set_files(ROOT/'docs/Mythborne-V5-Endgame.json')
    click(p,'[data-accept]')
    p.wait_for_function('a.save.slotIndex===1')


def launch_loss(p,holds):
    click(p,'[data-nav=campaign]')
    click(p,'#btn-launch-battle')
    p.wait_for_function("document.getElementById('btn-launch-battle')?.disabled")
    p.wait_for_timeout(600)
    assert len(holds)==1
    d=dict(before=p.evaluate(STATE))
    p.evaluate(RECOVER,1)
    p.wait_for_function('rehearsal.finished&&g.isReady()')
    p.wait_for_timeout(1300)
    d['restored']=p.evaluate(STATE)
    if not d['restored']['disabled'] and d['restored']['screen']=='campaign':
        click(p,'#btn-launch-battle')
        p.wait_for_function("a.screen==='battle'",timeout=10000)
    d['retry']=p.evaluate(STATE)
    holds[0].continue_()
    p.unroute('**/ui/brushfire.webp')
    p.wait_for_timeout(950)
    d['late']=p.evaluate(STATE)
    return d


def rapid_reserve(p):
    import_endgame(p)
    click(p,'[data-nav=campaign]')
    p.wait_for_function("g.battleAssetsLoaded")
    if not p.locator('[data-reserve]:visible').count():
        click(p,'[data-plan=reserves]')
    # Two separate reserve choices, same destination. Do not interpret
    # the explicit second choice as an accidental double-tap of the first.
    stage=p.locator('[data-form-slot="0"]:visible')
    first=p.locator('[data-reserve]:visible').first.get_attribute('data-reserve')
    click(p,'[data-reserve="'+first+'"]')
    p.evaluate("""()=>{window.hits=[];window.addEventListener('click',e=>hits.push([e.target.closest('[data-form-slot],[data-reserve]')?.dataset.formSlot??'pick',e.timeStamp]),{capture:true})}""")
    stage.click()
    assert p.evaluate("a.save.formation[0]")==first
    if not p.locator('[data-reserve]:visible').count():
        click(p,'[data-plan=reserves]')
    second=p.locator('[data-reserve]:visible').first.get_attribute('data-reserve')
    click(p,'[data-reserve="'+second+'"]')
    stage.click()
    d=p.evaluate('()=>({hits,selected:a.save.formation[0],reserve:a.campaign.reserveId,screen:a.screen,games:a.save.totalBattles,gl:g.gl.getError()})')
    d.update(first=first,second=second)
    return d


def swap_cache(p):
    """Only the current and last distinct choices need to be warm on the formation page."""
    return p.evaluate("""async()=>{
      const a=['axes','genesis-sky'],b=['omens'],c=['realms'];
      const choose=s=>g.loadBattleAssets(true,'east_sea',s);
      const present=s=>s.every(k=>g.hasPainting(k));
      await choose(a);
      await choose(b);
      await choose([...b]);
      const warm=present(a)&&present(b);
      await choose(c);
      return {warm,previous:present(b),current:present(c),old:a.filter(k=>g.hasPainting(k)),
        ready:g.battleAssetsLoaded,jobs:g.paintingJobs.size,gl:g.gl.getError()};
    }""")


def launch_during_load(p, holds, case):
    import_endgame(p)
    click(p,'[data-nav=campaign]')
    click(p,'[data-select-ch="1"]')
    click(p,'[data-select-stage="1-1"]')
    click(p,'#btn-launch-battle')
    p.wait_for_function("document.getElementById('btn-launch-battle')?.disabled")
    d={'before':p.evaluate(STATE)}
    if case=='stage':
        click(p,'[data-select-stage="1-2"]')
    elif case=='swap':
        if not p.locator('[data-reserve]:visible').count():
            click(p,'[data-plan=reserves]')
        click(p,'[data-reserve]')
        click(p,'[data-form-slot="0"]')
    elif case=='tab':
        click(p,'[data-camp-tab=deck]')
    else:
        click(p,'[data-nav=roster]')
        p.wait_for_function("a.screen==='roster'")
    d['changed']=p.evaluate(STATE)
    for _ in range(300):
        if holds:
            break
        p.wait_for_timeout(40)
    assert len(holds)==1
    holds.pop().continue_()
    p.wait_for_function('g.battleAssetsLoaded')
    p.wait_for_timeout(720)
    d['after']=p.evaluate(STATE)
    if d['after']['screen']=='campaign':
        click(p,'#btn-launch-battle')
        p.wait_for_function("a.screen==='battle' && !a.arrival.active")
        d['retry']=p.evaluate(STATE)
    return d


def check_launch(d,case):
    assert d['after']['games']==d['before']['games'] and not d['after']['gl']
    if case=='nav':
        assert d['after']['screen']=='roster'
        return
    assert d['after']['screen']=='campaign' and not d['after']['disabled']
    assert d['retry']['games']==d['before']['games']+1 and not d['retry']['gl']
    assert d['retry']['stage']==d['changed']['current']
    assert d['retry']['launched']==[unit for unit in d['changed']['selected'] if unit]
    if case=='swap':
        assert d['changed']['selected']!=d['before']['selected']
    if case=='stage':
        assert d['changed']['current']=='1-2'


def recover(p,case,requests):
    count=1 if case=='saveData' else 2
    if case=='double':
        click(p,'[data-nav=packs]')
        p.wait_for_function("a.screen==='packs' && g.sources.has('skyarchive')")
        click(p,'[data-nav=campaign]')
        click(p,'#btn-launch-battle')
        p.wait_for_function("a.screen==='battle'&&!a.arrival.active&&!a.choreo.isBusy()")
        click(p,'#btn-execute-arena')
        p.wait_for_function("!!a.choreo.action")
    p.evaluate(RECOVER,count)
    p.wait_for_function('rehearsal.finished && g.isReady() && !document.querySelector("#opening").open')
    if case=='double':
        p.wait_for_function('a.battleTime>rehearsal.resumed[1]+300')
    else:
        p.wait_for_timeout(2200)
    d=p.evaluate('rehearsal')
    d['after']=p.evaluate(STATE)
    d['vault']=p.evaluate("[...g.sources.keys()].filter(k=>['skyarchive','caskets','invocations'].includes(k))")
    d['battleRequests']=[key for key in requests if key in {
        'brushfire.webp','genesis.webp','incarnations.webp','epiphanies.webp','streaks.webp'}]
    return d


def cast_retry(p):
    key='**/ui/pilgrimage.webp'
    failed=[]
    def abort(route):
        failed.append(route.request.url.split('/')[-1])
        route.abort()
    p.route(key,abort)
    click(p,'[data-nav=campaign]')
    click(p,'#btn-launch-battle')
    p.get_by_text('战场载入失败，请重试').first.wait_for()
    d={'failures':failed,'before':p.evaluate(STATE)}
    p.unroute(key,abort)
    click(p,'#btn-launch-battle')
    p.wait_for_function("a.screen==='battle'&&!a.arrival.active")
    d['after']=p.evaluate(STATE)
    d['loaded']=p.evaluate("g.sources.has('pilgrimage')")
    return d


def stale_cast(p):
    """Both a retained sky and a resident weapon complete after the new formation enters."""
    held=[]
    for asset in ('genesis-sky.webp','axes.png'):
        p.route('**/ui/'+asset,lambda r:held.append(r))
    p.evaluate("""()=>{
      window.previousCast=g.loadBattleAssets(false,'east_sea',['genesis-sky','axes','dawn']);
    }""")
    for _ in range(200):
        if len(held)==2:
            break
        p.wait_for_timeout(30)
    assert len(held)==2
    click(p,'[data-nav=campaign]')
    click(p,'#btn-launch-battle')
    p.wait_for_function("a.screen==='battle'&&!a.arrival.active")
    for route in held:
        route.continue_()
    p.evaluate('previousCast')
    return p.evaluate("""()=>({
      kept:['genesis-sky','axes','dawn'].filter(k=>g.sources.has(k)||g.textures.has(k)),
      jobs:g.paintingJobs.size,current:g.paintings,active:g.battleAssetsLoaded,gl:g.gl.getError()
    })""")


def interrupted_opening(p):
    """The restored title must run without waiting for the obsolete index."""
    p.wait_for_function('window.delayedIndex && window.__MYTHBORNE__?.gl')
    p.evaluate('window.a=__MYTHBORNE__;window.g=a.gl;true')
    p.evaluate(RECOVER,1)
    p.wait_for_function('rehearsal.finished && g.isReady() && !document.querySelector("#opening").open')
    sample="""()=>({time:a.time,open:document.querySelector('#opening').open,
      textInOpening:!!document.querySelector('#opening #fx-text-layer'),
      screen:a.uiLayer.dataset.screen,ready:g.isReady(),gl:g.gl.getError()})"""
    p.wait_for_timeout(350)
    result={'before':p.evaluate(sample)}
    p.evaluate('rejectIndex()')
    p.wait_for_timeout(350)
    result['after']=p.evaluate(sample)
    result['settings']=False
    if not result['after']['open'] and result['after']['time']>0:
        click(p,'[data-open-modal=settings]')
        p.wait_for_function('a.modal==="settings"')
        result['settings']=True
    return result


def optional_recovery(p,case):
    """A failed background load must not force a reload of the title."""
    failures=[]
    def fail(route):
        failures.append(route.request.url.split('/')[-1])
        route.abort()
    panel=case=='panelLoss'
    if panel:
        p.evaluate('async()=>{await a.loadVault();window.panelSource=g.sources.get("caskets")}')
    path='**/ui/caskets.png' if panel else '**/scenes/east_sea_mid.png'
    p.route(path,fail)
    if not panel:
        p.evaluate("g.loadBattleAssets(false,'east_sea').catch(()=>{})")
        p.wait_for_function("g.battleAssetsLoaded && !g.hasRealm('east_sea')")
    p.evaluate(RECOVER,1)
    p.wait_for_function("""rehearsal.finished ||
        document.querySelector('#opening p').textContent.includes('未能载入')""")
    d=p.evaluate("""()=>({finished:!!rehearsal.finished,ready:g.isReady(),
        panelReused:!!window.panelSource && panelSource===g.sources.get('caskets')})""")
    p.unroute(path,fail)
    d['failures']=failures
    if d['finished']:
        if panel:
            click(p,'[data-nav=packs]')
            p.wait_for_function("a.screen==='packs'")
            d['usable']=p.evaluate("g.sources.has('caskets')")
        else:
            click(p,'[data-nav=campaign]')
            click(p,'#btn-launch-battle')
            p.wait_for_function("a.screen==='battle'&&!a.arrival.active")
            d['usable']=p.evaluate("g.hasRealm('east_sea') && a.save.totalBattles===1")
        d['gl']=p.evaluate('g.gl.getError()')
    return d


RESULTS = {
    'resultHero':'[data-result-rite]', 'resultSource':'[data-result-source]',
    'resultGift':'[data-result-gift=deity]', 'resultTreasure':'[data-result-gift=treasure]',
    'leaveGift':'[data-result-gift=deity]', 'leaveTreasure':'[data-result-gift=treasure]',
}


def skip_space(p):
    """Hold the real key across a turn boundary. No synthetic battle events."""
    import_endgame(p)
    click(p,'[data-nav=campaign]')
    p.evaluate("""()=>{
      const start=a.startBattle.bind(a);
      a.startBattle=stage=>start(stage,3201);
    }""")
    click(p,'#btn-launch-battle')
    p.wait_for_function("a.screen==='battle'&&!a.arrival.active&&!a.choreo.isBusy()")
    p.evaluate("""()=>{
      document.activeElement?.blur();
      window.repeats=0;
      window.addEventListener('keydown',e=>{if(e.code==='Space'&&e.repeat)repeats++});
    }""")
    p.keyboard.press('Space')
    p.wait_for_function("""a.choreo.isBusy()&&[...a.presentation.numbers]
      .some(n=>n.element.isConnected&&+getComputedStyle(n.element).opacity>.3)""")
    read="""()=>({labels:document.querySelectorAll('#fx-text-layer .float-text').length,
      busy:a.choreo.isBusy(),round:a.battleState.round,phase:a.battleState.phase,
      rng:a.battleState.rngState,gl:g.gl.getError(),repeats})"""
    before=p.evaluate(read)
    p.keyboard.down('Space')
    after=p.evaluate(read)
    for _ in range(3):
        p.keyboard.down('Space')
    p.keyboard.up('Space')
    return dict(before=before,after=after,held=p.evaluate(read))


def cold_result(p,case):
    """Win a real 1-1. Stage just the rare reward in memory after settlement."""
    p.evaluate("""()=>{
        const start=a.startBattle.bind(a);
        a.startBattle=stage=>start(stage,2719);
        a.setAutoPlay(true);
        a.setBattleSpeed(3);
    }""")
    click(p,'[data-nav=campaign]')
    click(p,'#btn-launch-battle')
    p.wait_for_selector('.settlement')
    assert p.locator('.settlement.won').count()==1
    target=p.evaluate("""()=>{
        if (a.book||a.packSession) throw Error('Cold path was preloaded');
        window.settled=JSON.stringify(localStorage);
        const id=a.battleResult.report.unitReports[0].deityId;
        a.save.daoSource=999;
        Object.assign(a.save.roster[id],{level:50,awakened:false});
        Object.assign(a.battleResult.reward,{source:1,bonusPack:'epic',bonusTreasurePack:'innate'});
        a.renderUi();
        return id;
    }""")
    if case.startswith('leave'):
        held=[]
        p.route('**/ui/caskets.png',lambda route:held.append(route))
        click(p,RESULTS[case])
        for _ in range(100):
            if held:
                break
            p.wait_for_timeout(25)
        assert held
        click(p,'[data-result-tab=formation]')
        p.wait_for_function("a.screen==='campaign'")
        for r in held:
            r.continue_()
        p.wait_for_function("!!a.packSession")
        p.unroute('**/ui/caskets.png')
    else:
        click(p,RESULTS[case])
        p.wait_for_function("a.screen!=='battle'")
    p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
    return p.evaluate("""target=>({target,screen:a.screen,gl:g.gl.getError(),
        stable:settled===JSON.stringify(localStorage),games:a.save.totalBattles,
        rite:a.rite?.id??null,book:a.book?.id??null,mode:a.packSession?.mode??null,
        tier:a.packSession?.mode==='deity'?a.packSession.deityTierId:a.packSession?.treasureTierId??null})""",target)


def enter_manual(p):
    click(p,'[data-nav=campaign]')
    p.evaluate("""()=>{const start=a.startBattle.bind(a);a.startBattle=stage=>start(stage,2719)}""")
    click(p,'#btn-launch-battle')
    p.wait_for_function("a.screen==='battle'&&!a.arrival.active&&!a.choreo.isBusy()")


def busy_preload(p,holds,requests,launch):
    """Deliver the vault's idle turn while startup or launch is blocked on a sheet."""
    def idle():
        p.wait_for_function('idleJobs.length>0')
        p.evaluate('()=>{idleJobs.shift()()}')
    for _ in range(3):
        idle()
    p.wait_for_function('idleJobs.length>0')
    if launch:
        click(p,'[data-nav=campaign]')
        click(p,'#btn-launch-battle')
        p.wait_for_function('document.getElementById("btn-launch-battle")?.ariaBusy==="true"')
    else:
        for _ in range(400):
            if holds:
                break
            p.wait_for_timeout(25)
        assert holds and not p.evaluate('g.battleAssetsLoaded')
    idle()
    p.evaluate('()=>a.vaultModPromise?.then(()=>true)')
    sheets={'skyarchive.png','caskets.png','invocations.png'}
    competed=sorted(sheets.intersection(requests))
    assert holds
    holds[0].continue_()
    if launch:
        p.wait_for_function("a.screen==='battle'&&!a.arrival.active")
        click(p,'#btn-retreat')
        click(p,'[data-retreat]')
        click(p,'[data-nav=packs]')
        p.wait_for_function("a.screen==='packs'")
    elif not competed:
        p.wait_for_function('g.battleAssetsLoaded')
        idle()
        p.wait_for_function('!!a.vaultMod')
    return dict(competed=competed,loaded=sorted(sheets.intersection(requests)),gl=p.evaluate('g.gl.getError()'))


def hand_interrupt(p,case):
    """Lose capture or rotate after crossing the play threshold, before release."""
    enter_manual(p)
    card=p.locator('.hand-card.playable').first
    read="""()=>({hand:a.battleState.hand.map(c=>c.uid),spirit:a.battleState.spirit,
      played:a.battleState.cardsPlayedThisRound,drag:!!a.handFan.drag,
      preview:!!a.hoveredCardPreview,armed:a.handFan.isArmed(),flight:a.handFan.isCardInFlight(),
      marked:!!document.querySelector('.dragging,.has-cast-ready,.cast-ready'),gl:g.gl.getError()})"""
    def lift():
        box=card.bounding_box()
        x=box['x']+box['width']/2
        p.mouse.move(x,box['y']+box['height']/2)
        p.mouse.down()
        p.mouse.move(x,box['y']-145,steps=6)
        assert p.locator('.hand-card.cast-ready').count()==1
    before=p.evaluate(read)
    if case=='handRotate':
        card.click()
        assert p.evaluate('a.handFan.isArmed()')
        p.set_viewport_size(dict(width=844,height=390))
        p.wait_for_function('a.board.width===844')
        rotated=p.evaluate(read)
        p.set_viewport_size(dict(width=1440,height=810))
        p.wait_for_function('a.board.width===1440')
    else:
        rotated=before
    lift()
    if case=='handRotate':
        p.set_viewport_size(dict(width=390,height=844))
        p.wait_for_function('a.board.width===390')
    else:
        card.evaluate('(el)=>el.releasePointerCapture(a.handFan.drag.id)')
    p.mouse.move(206,275)
    interrupted=p.evaluate(read)
    p.mouse.up()
    released=p.evaluate(read)
    if released==before:
        lift()
        p.mouse.up()
        p.wait_for_function('!a.handFan.isCardInFlight()')
    return dict(before=before,rotated=rotated,interrupted=interrupted,released=released,retry=p.evaluate(read))


def armed_hidden(p):
    """A visibility change need not be accompanied by window blur."""
    enter_manual(p)
    card=p.locator('.hand-card.playable').first
    read="""()=>({hand:a.battleState.hand.map(c=>c.uid),spirit:a.battleState.spirit,
        played:a.battleState.cardsPlayedThisRound,armed:a.handFan.isArmed(),
        preview:!!a.hoveredCardPreview,flight:a.handFan.isCardInFlight(),gl:g.gl.getError()})"""
    before=p.evaluate(read)
    card.click()
    armed=p.evaluate(read)
    p.evaluate("""()=>{
        Object.defineProperty(document,'hidden',{configurable:true,value:true});
        try { document.dispatchEvent(new Event('visibilitychange')); }
        finally {
          delete document.hidden;
          document.dispatchEvent(new Event('visibilitychange'));
        }
    }""")
    resumed=p.evaluate(read)
    card.click()
    return dict(before=before,armed=armed,resumed=resumed,retap=p.evaluate(read))


def arc_rotate(p):
    """Hold the first frame of a critical hit through both density changes."""
    enter_manual(p)
    p.evaluate("""()=>{
      const v=a.presentation, sync=v.sync.bind(v);
      v.sync=(banner,gl,settings,dt,lens)=>sync(banner,gl,settings,0,lens);
      v.callout(a.fxTextLayer,{text:'-9854',value:'-9854',cls:'ft-crit',
        relative:5,x:g.width/2,y:g.height/2},g.width,g.height);
      v.sync(null,g,a.settings,0,a.choreo);
      window.bolt=a.fxTextLayer.querySelector('.damage-arc canvas');
    }""")
    read="""()=>{
      const c=bolt.getContext('2d');
      return [bolt.width,bolt.height,bolt.isConnected,
        c.getImageData(0,0,bolt.width,bolt.height).data.some(x=>x>0),g.gl.getError()];
    }"""
    samples=[p.evaluate(read)]
    for w,h in ((390,844),(844,390)):
        p.set_viewport_size(dict(width=w,height=h))
        p.wait_for_function('w=>a.board.width===w',arg=w)
        samples.append(p.evaluate(read))
    return dict(samples=samples)


def result_cache(p):
    """Keep cut-ins enabled through a real result, then rotate the ledger."""
    enter_manual(p)
    read="""()=>({paintings:a.presentation.studies.size,
      requested:[...a.presentation.brushes.keys()].filter(k=>k.startsWith('ui/oaths/')).length,
      gl:g.gl.getError()})"""
    active=p.evaluate(read)
    for _ in range(5):
        click(p,'#btn-execute-arena')
        p.evaluate('document.activeElement?.blur()')
        p.keyboard.press('Space')
        p.wait_for_function('!a.choreo.isBusy()')
        if p.locator('.settlement').count():
            break
    p.wait_for_selector('.settlement')
    settled=p.evaluate(read)
    p.set_viewport_size(dict(width=844,height=390))
    p.wait_for_function('g.width===844')
    p.wait_for_function("getComputedStyle(document.querySelector('.settlement')).opacity==='1'")
    passes=p.evaluate("""async()=>{
      const begin=g.beginScenePass.bind(g), cameo=g.drawCameos.bind(g);
      let arena=0,portraits=0;
      g.beginScenePass=(...args)=>{arena++;return begin(...args)};
      g.drawCameos=(...args)=>{portraits++;return cameo(...args)};
      for(let i=0;i<12;i++)await new Promise(requestAnimationFrame);
      return {arena,portraits};
    }""")
    return dict(active=active,settled=settled,rotated=p.evaluate(read),passes=passes)


def run(browser,site,case):
    p=browser.new_page(viewport=dict(width=1440,height=810),locale='zh-CN')
    p.set_default_timeout(45000)
    errors,holds,requests=[],[],[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('request',lambda r:requests.append(r.url.split('/')[-1]))
    if case in ('busyPreload','idlePreload'):
        p.add_init_script('('+INITIAL.replace('saveData:true','saveData:false')+')();'+"""
          window.idleJobs=[];
          const request=window.requestIdleCallback.bind(window);
          window.requestIdleCallback=(cb,options)=>options?.timeout===350
            ? idleJobs.push(cb) : request(cb,options);
        """)
    else:
        p.add_init_script('('+INITIAL+')()')
    if case=='openingLoss':
        p.add_init_script('('+DELAY_INDEX+')()')
    if case in ('stage','swap','tab','nav','busyPreload','idlePreload'):
        p.route('**/ui/brushfire.webp',lambda r:holds.append(r))
    if case=='launchLoss':
        p.route('**/ui/brushfire.webp',lambda r:r.continue_() if holds else holds.append(r))
    p.goto(site,wait_until='domcontentloaded')
    if case=='openingLoss':
        d=interrupted_opening(p)
        d['errors']=errors
        p.close()
        return d
    p.wait_for_function('window.__MYTHBORNE__?.gl?.isReady()&&!document.querySelector("#opening").open')
    p.evaluate("window.a=__MYTHBORNE__;window.g=a.gl;true")
    if case in ('busyPreload','idlePreload'):
        d=busy_preload(p,holds,requests,case=='busyPreload')
    elif case in ('handRotate','handCapture'):
        d=hand_interrupt(p,case)
    elif case=='armedHidden':
        d=armed_hidden(p)
    elif case=='arcRotate':
        d=arc_rotate(p)
    elif case=='resultCache':
        d=result_cache(p)
    elif case in RESULTS:
        d=cold_result(p,case)
    elif case=='space':
        d=skip_space(p)
    elif case=='launchLoss':
        d=launch_loss(p,holds)
    elif case=='swapCache':
        d=swap_cache(p)
    elif case=='rapidReserve':
        d=rapid_reserve(p)
    elif case in ('double','saveData'):
        d=recover(p,case,requests)
    elif case in ('partialLoss','panelLoss'):
        d=optional_recovery(p,case)
    elif case=='castRetry':
        d=cast_retry(p)
    elif case=='staleCast':
        d=stale_cast(p)
    elif case=='linkRetry':
        d=p.evaluate(LINK_FAILURE)
    else:
        d=launch_during_load(p,holds,case)
    d['errors']=errors
    p.close()
    return d


def validate(case,d):
    assert not d['errors']
    if case in ('busyPreload','idlePreload'):
        assert not d['competed'] and len(d['loaded'])==3 and not d['gl']
    elif case in ('handRotate','handCapture'):
        assert d['before']==d['rotated']==d['interrupted']==d['released']
        assert d['retry']['played']==1 and not d['retry']['gl']
    elif case=='armedHidden':
        assert d['before']==d['resumed'] and not d['before']['gl']
        assert d['armed']==d['retap']==dict(d['before'],armed=True,preview=True)
    elif case=='arcRotate':
        assert d['samples']==[[w,h,True,True,0] for w,h in ((560,260),(280,130),(560,260))]
    elif case=='resultCache':
        assert d['active']['requested'] and not d['active']['gl']
        assert d['settled']==d['rotated']==dict(requested=0,paintings=0,gl=0)
        assert d['passes']['arena']==0 and d['passes']['portraits']>0
    elif case=='launchLoss':
        assert d['before']['disabled'] and not d['restored']['disabled']
        assert d['restored']['screen']=='campaign' and not d['restored']['games']
        for key in ('retry','late'):
            assert d[key]['screen']=='battle' and d[key]['games']==1 and not d[key]['gl']
    elif case=='space':
        assert d['before']['labels'] and d['before']['busy'] and d['held']['repeats']==3
        for step in ('after','held'):
            s=d[step]
            assert not s['labels'] and not s['busy'] and not s['gl']
            assert s['round']==2 and s['phase']=='player_planning' and s['rng']==d['before']['rng']
    elif case in RESULTS:
        assert d['stable'] and not d['gl'] and d['games']==1
        if case.startswith('leave'):
            assert d['screen']=='campaign'
        elif case in ('resultSource','resultHero'):
            assert d['screen']=='roster' and d['target']==d['rite']==d['book']
        else:
            expected=('deity','epic') if case=='resultGift' else ('treasure','innate')
            assert d['screen']=='packs' and (d['mode'],d['tier'])==expected
    elif case=='rapidReserve':
        assert d['screen']=='campaign' and d['selected']==d['second']!=d['first'] and not d['gl']
    elif case=='swapCache':
        assert d['warm'] and d['previous'] and d['current'] and d['ready']
        assert not d['old'] and not d['jobs'] and not d['gl']
    elif case=='openingLoss':
        for key in ('before','after'):
            state=d[key]
            assert state['time']>0 and state['ready'] and state['screen']=='title'
            assert not state['open'] and not state['textInOpening'] and not state['gl']
        assert d['settings'] and d['after']['time']>d['before']['time']
    elif case in ('partialLoss','panelLoss'):
        assert d['finished'] and d['ready'] and d['usable'] and not d['gl']
        if case=='panelLoss':
            assert d['panelReused'] and not d['failures']
        else:
            assert d['failures']==['east_sea_mid.png']
    elif case=='linkRetry':
        assert d['failed'] and not d['installed'] and d['retried']
        assert d['released']==2 and d['linked']==8 and d['retained']<=2 and not d['gl']
    elif case=='castRetry':
        assert d['failures'] and d['before']['screen']=='campaign' and d['before']['games']==0
        assert d['loaded'] and d['after']['games']==1 and not d['after']['gl']
    elif case=='staleCast':
        assert d['active'] and not d['kept'] and not d['gl'] and not d['jobs']
    elif case in ('double','saveData'):
        assert d['finished'] and not d['after']['gl'] and not d['unready']
        assert d['frozen']==d['resumed'] and d['losses']==d['restores']
        if case=='double':
            assert d['restores']==2 and d['after']['games']==1 and len(d['vault'])==3
        else:
            assert not d['battleRequests'] and not d['after']['ready']
    else:
        check_launch(d,case)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('web',type=Path)
    parser.add_argument('out',type=Path)
    parser.add_argument('--baseline',action='store_true')
    parser.add_argument('--cases',default='stage,swap,tab,nav,saveData,double,castRetry,linkRetry,staleCast,openingLoss,launchLoss,partialLoss,panelLoss,space,swapCache,rapidReserve,'
                        +'busyPreload,idlePreload,handRotate,handCapture,armedHidden,arcRotate,resultCache,'+','.join(RESULTS))
    args=parser.parse_args()
    if args.out.exists():
        parser.error('Choose a fresh output path')
    args.out.parent.mkdir(parents=True,exist_ok=True)
    failed=[]
    with local_web(args.web.resolve()) as site,sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome',args=['--enable-webgl','--ignore-gpu-blocklist'])
        data={'browser':browser.version,'baseline':args.baseline,'tests':{}}
        for case in args.cases.split(','):
            # The baseline compiles all realm shaders and has no cast-specific queue.
            if case in ('linkRetry','staleCast','swapCache') and args.baseline:
                continue
            d=run(browser,site,case)
            data['tests'][case]=d
            try:
                validate(case,d)
                d['ok']=True
            except AssertionError:
                failed.append(case)
                d['ok']=False
            print(case,d['ok'],d['errors'],flush=True)
        browser.close()
    args.out.write_text(json.dumps(data,indent=2,ensure_ascii=False),encoding='utf8')
    if not args.baseline and failed:
        raise AssertionError(failed)


if __name__=='__main__':
    main()
