#!/usr/bin/env python3
"""Isolated, public-build adversarial replays. Requires v3_film_ordeal.js fixtures.

python -X utf8 scripts/v3_film_ordeal.py --web dist --name ordeal-candidate
"""
from __future__ import annotations

import argparse
import json
import re

from playwright.sync_api import sync_playwright
from v3_film import ROOT, OUTPUT, verify_web, local_web, select_stage
from v3_film_present import READY, SOUND_READY, write


TRACK = """seed=>{
  const game=window.game=window.__MYTHBORNE__;
  const go=game.startBattle.bind(game);
  const attempts=window.attempts=[];
  game.startBattle=(stage)=>{
    const start=performance.now();
    const rows=[];
    const log={stage:stage.id,start,rows};
    attempts.push(log);
    const result=go(stage,seed);
    let last='',prev=start,maxGap=0,peakLabels=0,frames=0;
    const tick=()=>{
      const now=performance.now(), elapsed=Math.round(now-start);
      maxGap=Math.max(maxGap,now-prev);
      prev=now;
      frames++;
      const s=game.battleState;
      if(!s)throw Error('Lost battle during presentation');
      const b=game.choreo.brief;
      const labels=game.fxTextLayer.childElementCount;
      peakLabels=Math.max(peakLabels,labels);
      const shown=Number(document.querySelector('#battle-round-pill')?.textContent?.match(/[0-9]+/)?.[0]??0);
      const id=b?.id??0, phase=b?.phase??'', index=b?.index??0;
      const key=[s.round,shown,s.phase,s.totalCardsPlayed,s.hand.length,game.modal,id,index,phase,game.battleAutoPlay,!!game.battleResult].join('/');
      if(last!==key) {
        rows.push({elapsed,round:s.round,shown,id,phase,index,cards:s.totalCardsPlayed,
          piles:[s.hand.length,s.drawPile.length,s.discardPile.length,s.exhaustPile.length],
          modal:game.modal,auto:game.battleAutoPlay,actor:b?.cast?.deityId,skill:b?.cast?.skillName,
          labels,flight:game.handFan.isCardInFlight(),finished:!!game.battleResult});
        last=key;
      }
      if(!game.battleResult)requestAnimationFrame(tick);
      else Object.assign(log,{elapsed,maxGap,peakLabels,frames,winner:game.battleResult.winner,
        rounds:game.battleResult.rounds,reward:game.battleResult.reward??null,
        endHp:s.units.map(u=>[u.uid,u.hp]),rngState:s.rngState,cards:s.totalCardsPlayed,
        left:s.hand.length+s.drawPile.length+s.discardPile.length,exhaust:s.exhaustPile.length,
        staleFx:document.querySelectorAll('.cf-flight-card,.cf-phantom,.cf-exhaust-husk').length});
    };
    requestAnimationFrame(tick);
    return result;
  };
}"""


def replay(browser,origin,out,fixture,trial,errors,fast,finish):
    stage,goal=fixture['stage'],fixture['expected']
    hero=fixture['hero']
    config=dict(autoPlayCards=True,battleSpeed=3 if not trial or fast else 1,quality='high',
                reducedMotion=False,muted=False,skipUltCutscene=False)
    out.mkdir(exist_ok=False)
    save=fixture['save']
    write(out/'input.json',dict(**fixture,settings=config))
    ctx=browser.new_context(viewport={'width':1280,'height':720},locale='zh-CN',has_touch=True,
                            device_scale_factor=1,accept_downloads=False,service_workers='block')
    ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
    page=ctx.new_page()
    page.set_default_timeout(8500)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text[:220]) if m.type=='error' else None)
    for key,data in [('mythborne_save_v1_slot_0',save),('mythborne_settings_v1',config)]:
        page.add_init_script(f"if(location.origin==={json.dumps(origin)}&&!localStorage.getItem('{key}'))localStorage.setItem('{key}',{json.dumps(json.dumps(data))})")
    snaps=[]
    notes=[]
    def snap(name,delay=0):
        if delay: page.wait_for_timeout(delay)
        page.screenshot(path=out/(name+'.png'),timeout=12000)
        row=page.evaluate("""()=>({screen:game.screen,modal:game.modal,tab:game.campaign.tab,
          width:innerWidth,at:performance.now(),shown:document.querySelector('#battle-round-pill')?.innerText,
          buttons:[...document.querySelectorAll('button')].filter(b=>b.offsetWidth&&b.offsetHeight).map(b=>{
            const {x,y,width:w,height:h}=b.getBoundingClientRect();
            return {key:b.id||Object.entries(b.dataset).flat().join('/'),disabled:b.disabled,word:b.innerText.slice(0,35),
              hit:b.contains(document.elementFromPoint(x+w/2,y+h/2))};
          }),text:document.querySelector('dialog[open],.destiny,#hand-fan-stage,.settlement')?.innerText.slice(0,900)})""")
        snaps.append(dict(name=name,**row))
        print(stage,name,row['screen'],row.get('shown',''),row['tab'],flush=True)
        return row

    def press(selector):
        b=page.locator(selector+':visible').first
        if page.viewport_size['width']<1000: b.tap()
        else: b.click()

    def ledger():
        return page.evaluate("""()=>{
          const s=JSON.parse(localStorage.getItem('mythborne_save_v1_slot_0'));
          delete s.updatedAt;
          return s;
        }""")

    def wait_finish(n):
        page.wait_for_function(f"attempts[{n}]?.winner",timeout=280000,polling=80)
        log=page.evaluate(f"attempts[{n}]")
        shown=sorted(set(r['shown'] for r in log['rows'])-{0})
        rows=log['rows']
        log['visualRounds']=shown
        # Do not bridge a deliberately paused interval between two auto ticks.
        log['widestStateInterval']=max((b['elapsed']-a['elapsed'] for a,b in zip(rows,rows[1:])
                                        if a['modal']==b['modal']=='none' and a['auto'] and b['auto']),default=0)
        write(out/f'attempt-{n}.json',log)
        assert log['stage']==stage,log['stage']
        for key in ('rounds','winner','endHp','rngState','cards'):
            assert log[key]==goal[key],(key,log[key],goal[key])
        assert not log['reward'] and not log['left'] and not log['staleFx'] and log['exhaust']==goal['cards']
        assert shown==list(range(1,goal['rounds']+1)),shown
        after=ledger()
        assert after==dict(before,totalBattles=before['totalBattles']+n+1),[k for k in after if after.get(k)!=before.get(k)]
        print('Matched engine, ledger and rounds',n,log['winner'],log['rounds'],log['elapsed'],'ms',flush=True)

    try:
        page.goto(origin,wait_until='domcontentloaded')
        page.wait_for_function(READY,timeout=30000)
        page.evaluate(TRACK,fixture['seed'])
        before=ledger()
        assert all(page.evaluate("k=>game.save[k]",k)==save[k] for k in ['formation','equippedTreasures','deckScrolls'])
        press('[data-nav=campaign]')
        page.wait_for_function(SOUND_READY,timeout=30000)
        if trial:
            # Remember a different tab so that the defeat action must explicitly
            # return to formation, even if the last campaign visit was the deck.
            press('[data-camp-tab=deck]')
            press('[data-nav=roster]')
            press('[data-candidate='+hero+']')
            press('[data-destiny='+hero+']')
            snap('offer',660)
            press('[data-rite-act=next]')
        else:
            select_stage(page,stage)
            snap('launch',420)
            press('#btn-launch-battle')
        page.wait_for_function("game.battleState&&game.choreo",timeout=12000)
        snap('open',300)
        # Exhaust every playable card through the normal auto strategy. Pause
        # in a subsequent round at a real input boundary to inspect the pile.
        page.wait_for_function("n=>game.battleState.exhaustPile.length===n",arg=goal['cards'],timeout=55000)
        press('#btn-toggle-auto')
        page.wait_for_function("!game.choreo.isBusy()&&!game.handFan.isCardInFlight()&&!game.battleAutoPlay",timeout=40000)
        assert not page.evaluate("game.battleResult")
        snap('empty',420)
        if trial:
            for w,h in ((393,852),(568,320),(280,653),(1280,720)):
                page.set_viewport_size({'width':w,'height':h})
                snap(f'empty-{w}',380)
                hint=page.locator('.hand-empty-hint')
                assert '本场牌已用尽' in hint.inner_text()
                assert hint.evaluate("""el=>{
                  const {left,right,top,bottom}=el.getBoundingClientRect();
                  return left>=0&&right<=innerWidth&&top>=0&&bottom<=innerHeight&&
                    [...el.children].every(e=>e.getBoundingClientRect().height<el.clientHeight*.45);
                }""")
        press('#btn-open-exhaust-pile')
        page.wait_for_selector('dialog[open] .pile')
        assert page.locator('dialog[open] .pile details').count()==goal['cards']
        press('dialog[open] .pile summary')
        snap('piles',400)
        page.keyboard.press('Escape')
        page.wait_for_function("game.modal==='none'")
        press('#btn-toggle-auto')
        for n in ([3] if trial else [5,10,15,20,24,25]):
            page.wait_for_function("n=>Number(document.getElementById('battle-round-pill')?.textContent?.match(/[0-9]+/)?.[0]||0)>=n",arg=n,timeout=125000)
            snap('round-'+str(n),90)
        wait_finish(0)
        if trial:
            row=snap('defeat',760)
            assert '应劫未成' in row['text'] and page.locator('[data-rite-act=arrange]').count()==1
            page.set_viewport_size({'width':393,'height':852})
            snap('defeat-mobile',540)
            press('[data-rite-act=next]')
            page.wait_for_function("attempts.length===2 && !game.battleResult")
            snap('retry-mobile',590)
            wait_finish(1)
            page.set_viewport_size({'width':844,'height':390})
            snap('defeat-wide',520)
            press('[data-rite-act=arrange]')
            page.wait_for_function("game.screen==='campaign'&&!game.battleState")
            row=snap('regroup',510)
            if row['tab']!='formation':
                notes.append('Adjust lineup did not open formation')
        else:
            page.wait_for_selector('#btn-retry-battle')
            snap('timeout',1100)
            assert '战至回合上限' in page.locator('body').inner_text() and '李靖' in page.locator('body').inner_text()
            assert page.locator('[data-result-hero=baize][data-result-rite]').count()==2
            assert '应劫' in page.locator('.regroup [data-result-hero=baize]').inner_text()
            if finish=='deck':
                press('[data-result-tab=deck]')
                page.wait_for_function("game.screen==='campaign'&&game.campaign.tab==='deck'&&!game.battleState")
                snap('adjust',580)
            else:
                press(('.regroup ' if finish=='shortcut' else '.war-row')+'[data-result-hero=baize]')
                page.wait_for_selector('[data-rite-act=next]')
                assert page.locator('[data-rite-act=next]').inner_text().strip()=='应劫'
                snap('trial-direct',570)
                press('[data-rite-act=back]')
                page.wait_for_function("game.screen==='roster'&&!game.battleState&&!game.rite")
                snap('trial-return',540)
        assert not page.locator('.cf-flight-card,.cf-phantom,.cf-exhaust-husk').count()
        assert not page.evaluate("game.choreo.isBusy()||game.handFan.isCardInFlight()||game.modal!=='none'")
    except Exception:
        page.screenshot(path=out/'interruption.png')
        write(out/'interruption.json',page.evaluate('()=>window.attempts??[]'))
        raise
    finally:
        write(out/'screens.json',dict(screens=snaps,errors=errors,notes=notes))
        ctx.close()
    return notes


def main():
    cli=argparse.ArgumentParser()
    cli.add_argument('--name',required=True)
    cli.add_argument('--web',default='dist')
    cli.add_argument('--fixtures',default='ordeal-input')
    cli.add_argument('--mode',choices=['both','trial','cap'],default='both')
    cli.add_argument('--finish',choices=['deck','shortcut','ledger'],default='deck')
    cli.add_argument('--fast',action='store_true',help='Run the trial at turbo speed for a short UI smoke test')
    args=cli.parse_args()
    web=(ROOT/args.web).resolve()
    digest=verify_web(web)
    if not all(re.fullmatch('[A-Za-z0-9_-]+',x) for x in [args.name,args.fixtures]):
        raise ValueError('Invalid folder name')
    out=OUTPUT/args.name
    out.mkdir(parents=True,exist_ok=False)
    errors=[]
    notes=[]
    with local_web(web) as origin, sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-webgl','--ignore-gpu-blocklist'])
        try:
            for key in (['trial','cap'] if args.mode=='both' else [args.mode]):
                fixture=json.loads((OUTPUT/args.fixtures/(key+'.json')).read_text(encoding='utf-8'))
                notes.extend(replay(browser,origin,out/key,fixture,key=='trial',errors,args.fast,args.finish))
        finally:
            write(out/'run.json',dict(buildSha256=digest,browser=browser.version,errors=errors,notes=notes,options=vars(args)))
            browser.close()
    assert digest==verify_web(web) and not errors and not notes,(errors,notes)


if __name__=='__main__':
    main()
