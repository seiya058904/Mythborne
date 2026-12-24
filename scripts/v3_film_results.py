#!/usr/bin/env python3
"""Run real first, repeat, endless and losing battles. Collect result ledgers and isolated game tab captures."""
import argparse
from collections import deque
import json
import re
from v3_choreography import ROOT, source_browser
from v3_film_hands import READY, start_contact_sheet, export_contact_sheet

SIZES=[(1280,720),(393,852),(320,568),(280,653),(844,390),(667,375),(568,320),(768,1024),(1024,640),(1920,1080)]


def resize(page,w,h):
    page.set_viewport_size({'width':w,'height':h})
    page.wait_for_timeout(260)


def start(browser,url,speed,seed,errors,boss=False,calm=False,skip=False,duplicate=False,cast=None):
    page=browser.new_page(viewport={'width':1280,'height':720},device_scale_factor=1,
                          has_touch=True,locale='zh-CN')
    page.on('console',lambda m:errors.append(m.text[:240]) if m.type=='error' else None)
    page.on('pageerror',lambda e:errors.append(str(e)))
    settings=json.dumps({'autoPlayCards':True,'battleSpeed':speed,'reducedMotion':calm,'skipUltCutscene':skip})
    page.add_init_script(f"localStorage.setItem('mythborne_settings_v1',{json.dumps(settings)})")
    if cast:
        profile=json.dumps({**cast['save'],'slotIndex':0})
        page.add_init_script(f"localStorage.setItem('mythborne_save_v1_slot_0',{json.dumps(profile)})")
    page.goto(url,wait_until='domcontentloaded')
    page.wait_for_function(READY)
    if boss or duplicate:
        # The training budget is a labelled fixture. Level, skill and realm use ordinary growth.
        page.evaluate("""async ([boss,duplicate])=>{
          const {advanceGrowth}=await import('/src/engine/progression.ts');
          const {createFreshSave}=await import('/src/engine/saveManager.ts');
          const s=createFreshSave(0);
          if (boss) {
            s.gold+=50000;
            for (const id of s.formation) if(id&&!advanceGrowth(s,'deity',id,12-s.roster[id].level))
              throw Error('Fixture training failed');
          }
          if (duplicate) s.roster.sun_wukong={id:'sun_wukong',level:1,stars:1,realm:0,skillLv:1};
          localStorage.setItem('mythborne_save_v1_slot_0',JSON.stringify(s));
        }""",[boss,duplicate])
        page.reload(wait_until='domcontentloaded')
        page.wait_for_function(READY)
    page.evaluate("""seed=>{
      window.game=window.__MYTHBORNE__;
      const start=game.startBattle.bind(game);
      game.startBattle=stage=>start(stage,seed);
    }""",seed)
    page.locator('[data-nav=campaign]').first.click()
    if boss:
        page.locator('[data-select-stage="1-3"]').click()
    if cast:
        page.locator('[data-select-ch="6"]').click()
        page.locator(f'[data-select-stage="{cast["stage"]}"]').click()
    return page


def inspect(page,key,out,sheet=False):
    before=page.evaluate('()=>[game.save.gold,game.save.jade]')
    page.locator('#btn-retry-battle' if key=='repeat' else '#btn-launch-battle').click()
    page.mouse.move(0,0)
    if key=='loss':
        resize(page,844,390)
    if sheet:
        film=deque(maxlen=190)
        start_contact_sheet(page,film)
    page.wait_for_selector('.settlement',timeout=145000)
    if page.evaluate('game.settings.reducedMotion'):
        assert page.locator('.settlement').evaluate('el=>el.getAnimations({subtree:true}).length')==0
    page.wait_for_timeout(1380)
    evidence={}
    if sheet:
        page.stop_sheet()
        evidence['samples']=export_contact_sheet(list(film),out,key+'-frames')
    result=page.evaluate("""async ()=>{
        const {report,reward}=game.battleResult;
        const {formationPower,cardPower}=await import('/src/engine/power.ts');
        const s=game.save;
        const team=formationPower(s).total;
        const powers=report.unitReports.map(u=>cardPower(s,'deity',u.deityId).total);
        return {stage:game.battleStage.id,report,reward,team,powers,after:[s.gold,s.jade]};
    }""")
    print(key,result['stage'],result['report']['winner'],result['report']['rounds'],result.get('reward'),flush=True)
    assert result['report']['winner']==('enemy' if key=='loss' else 'player')
    assert result['stage']==(key if key.startswith('endless-') else {'loss':'5-3','boss':'1-3'}.get(key,'1-1'))
    reward=result.get('reward') or {}
    companion={'first':'sun_wukong','boss':'ao_bing'}.get(key)
    assert reward.get('companion')==companion
    assert page.locator('[data-result-companion]').count()==int(bool(companion))
    assert [a-b for a,b in zip(result['after'],before)]==[reward.get('gold',0),reward.get('jade',0)]
    if key!='loss':
        assert reward['firstClear']==(key!='repeat')
    shown=page.locator('.war-ledger .rating').all_text_contents()
    assert [int(re.sub(r'\D','',n)) for n in shown]==[result['team'],*result['powers']],shown
    if key!='loss':
        assert page.locator('[data-result-gift=deity]').count()==int(bool(reward.get('bonusPack')))
        assert page.locator('[data-result-gift=treasure]').count()==int(bool(reward.get('bonusTreasurePack')))
        for i,k in enumerate(('gold','jade')):
            assert int(page.locator(f'.bounty.{k} strong').inner_text().replace(',',''))==reward[k]
            assert int(re.sub(r'\D','',page.locator(f'.bounty.{k} small').inner_text()))==result['after'][i]
    else:
        assert not page.locator('.spoils,[data-result-gift],[data-result-next]').count()
    evidence.update({'before':before,'result':result,'screens':[]})
    for w,h in SIZES:
        resize(page,w,h)
        page.evaluate("""()=>document.querySelectorAll('.outcome-frame,.war-rows,.outcome-rewards').forEach(el=>el.scrollTop=0)""")
        page.wait_for_timeout(130)
        page.screenshot(path=out/f'{key}-{w}.png')
        geom=page.evaluate("""()=>[...document.querySelectorAll('.settlement,.outcome-frame,.war-ledger,.war-rows,.outcome-rewards,.settlement footer')].map(el=>({
           el:el.className||el.tagName,w:el.clientWidth,dx:el.scrollWidth-el.clientWidth,h:el.clientHeight,dy:el.scrollHeight-el.clientHeight
        }))""")
        prizes=page.locator('.bounty strong,.bounty small bdi').evaluate_all("""nodes=>nodes.map(el=>{
          const range=document.createRange(),box=el.closest('.bounty').getBoundingClientRect();
          range.selectNodeContents(el);
          const rects=[...range.getClientRects()];
          return {text:el.textContent,lines:rects.length,
            inside:rects.every(r=>r.left>=box.left-1&&r.right<=box.right+1)};
        })""")
        assert len(prizes)==(4 if reward else 0) and all(a['lines']==1 and a['inside'] for a in prizes),(w,key,prizes)
        evidence['screens'].append({'size':[w,h],'boxes':geom,'prizes':prizes})
        assert all(item['dx']<=1 for item in geom),(w,key,geom)
        if w>=1280:
            assert geom[1]['dy']<=1,(w,key,geom)
        jump=page.locator('[data-result-jump]')
        if w in (393,320):
            assert jump.is_visible()
            await_position="""()=>{
              const tab=document.querySelector('.metric-selector [aria-pressed=true]');
              const r=tab.getBoundingClientRect();
              return document.activeElement===tab && r.top>0 && r.bottom<innerHeight;
            }"""
            jump.tap()
            page.wait_for_function(await_position,timeout=2200)
            page.wait_for_timeout(445)
            page.screenshot(path=out/f'{key}-{w}-jump.png')
            page.locator('[data-measure=taken]').tap()
            assert page.locator('.settlement').get_attribute('data-score')=='taken'
            page.locator('[data-measure=dealt]').tap()
        elif w>=1024:
            assert not jump.is_visible()
        if w in (393,844,320):
            page.locator('.outcome-frame').evaluate('el=>el.scrollTop=el.scrollHeight')
            page.wait_for_timeout(180)
            page.screenshot(path=out/f'{key}-{w}-ledger.png')
    resize(page,1280,720)
    card_fields={'dealt':'cardDamage','taken':'','healed':'cardHealing','shielded':'cardShielding'}
    report=result['report']
    for m in ('shielded','taken','healed','dealt'):
        btn=page.locator(f'[data-measure="{m}"]')
        btn.click()
        assert page.locator('.settlement').get_attribute('data-score')==m
        assert btn.get_attribute('aria-pressed')=='true'
        total=sum(u[m] for u in report['unitReports'])+report.get(card_fields[m],0)
        assert int(btn.locator('strong').inner_text().replace(',',''))==total
        shown=page.locator(f'.war-row [data-value="{m}"] strong').all_text_contents()
        values=[u[m] for u in report['unitReports']]+[report.get(card_fields[m],0)]
        assert [int(x.replace(',','')) for x in shown]==values
        bars=page.locator(f'.war-row [data-value="{m}"]').evaluate_all("""nodes=>nodes.map(el=>({
          ratio:parseFloat(el.querySelector('i>i').style.getPropertyValue('--p')),
          peak:el.hasAttribute('data-peak'),track:el.querySelector('i').clientWidth,
          readable:el.querySelector('em')?.textContent || ''
        }))""")
        assert max(b['track'] for b in bars)-min(b['track'] for b in bars)<=1,(m,bars)
        for bar,value in zip(bars,values,strict=True):
            assert abs(bar['ratio']-(value/total if total else 0))<1e-6
            assert bar['peak']==bool(value and value==max(values))
            assert ('%' in bar['readable'])==bool(value)
        if m=='healed':
            page.wait_for_timeout(610)
            page.screenshot(path=out/f'{key}-healing.png')
    return evidence


def inspect_scroll(page,out,evidence):
    original=page.evaluate('game.save.deckScrolls')
    scroll='art_golden_elixir'
    assert len(original)==4 and all(original) and scroll not in original
    assert evidence['boss']['result']['reward']['unlockedScrollIds']==[scroll]
    page.locator(f'[data-result-scroll={scroll}]').tap()
    page.wait_for_selector(f'[data-candidate={scroll}][aria-pressed=true]',state='attached')
    page.wait_for_selector('[data-book=equip]')
    page.wait_for_timeout(490)
    page.screenshot(path=out/'scroll-detail.png')
    page.locator('[data-book=equip]').tap()
    page.wait_for_selector('.collection.comparing')
    page.locator('[data-slot-to="1"]').tap()
    page.wait_for_timeout(420)
    page.screenshot(path=out/'scroll-compare.png')
    assert page.evaluate('game.save.deckScrolls')==original
    page.locator('.ledger-buttons [data-book=cancel]').tap()
    page.wait_for_selector('[data-book=equip]')
    assert page.evaluate('game.save.deckScrolls')==original
    page.screenshot(path=out/'scroll-cancel.png')
    page.locator('[data-book=equip]').tap()
    page.locator('[data-slot-to="1"]').tap()
    page.locator('[data-book=commit]').tap()
    after=page.evaluate('game.save.deckScrolls')
    assert after==[original[0],scroll,*original[2:]]
    page.locator('.ledger-buttons [data-nav=campaign]').tap()
    page.wait_for_selector('[data-camp-tab=deck][aria-pressed=true]')
    page.wait_for_selector('[data-select-stage="1-3"][aria-pressed=true]',state='attached')
    page.wait_for_timeout(610)
    page.screenshot(path=out/'scroll-equipped.png')
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function(READY)
    assert page.evaluate('window.__MYTHBORNE__.save.deckScrolls')==after
    evidence['scrollRoute']={'before':original,'cancel':original,'commit':after,'reload':after}


def inspect_companion(page,out,reward,evidence,duplicate=False):
    hero=reward['companion']
    btn=page.locator(f'[data-result-companion={hero}]')
    assert bool(reward.get('duplicate'))==duplicate
    if duplicate:
        assert f"{reward['duplicate']:,} 修为已计入" in btn.inner_text()
    before=page.evaluate('id=>[game.save.roster[id],game.save.gold,game.save.jade]',hero)
    assert before[0]['id']==hero
    btn.tap()
    page.wait_for_selector(f'[data-candidate={hero}][aria-pressed=true]',state='attached')
    page.wait_for_selector('.book-tabs [data-book-tab=detail][aria-pressed=true]',state='attached')
    page.wait_for_timeout(560)
    page.screenshot(path=out/f'route-{hero}.png')
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function(READY)
    after=page.evaluate('id=>{const s=window.__MYTHBORNE__.save;return [s.roster[id],s.gold,s.jade]}',hero)
    assert before==after
    evidence['companion']={'detail':hero,'before':before,'afterReload':after}


def run(page,args,out,evidence):
    if args.endless:
        evidence['endless']=inspect(page,evidence['stage'],out,args.sheet)
        return
    if args.boss:
        evidence['boss']=inspect(page,'boss',out,args.sheet)
        reward=evidence['boss']['result']['reward']
        assert reward.get('bonusPack') and reward.get('bonusTreasurePack') and reward.get('unlockedScrollNames')
        resize(page,393,852)
        if args.boss=='companion':
            inspect_companion(page,out,reward,evidence)
            return
        if args.boss=='scroll':
            inspect_scroll(page,out,evidence)
            return
        if args.boss in ('deity','treasure'):
            tier=reward['bonusPack' if args.boss=='deity' else 'bonusTreasurePack']
            before=page.evaluate("()=>[game.save.freePacks,game.save.freeTreasurePacks,game.save.jade]")
            page.locator(f'[data-result-gift={args.boss}]').tap()
            page.wait_for_selector(f'[data-select-{args.boss}-pack="{tier}"][aria-pressed=true]',state='attached')
            assert page.evaluate("()=>[game.save.freePacks,game.save.freeTreasurePacks,game.save.jade]")==before
            evidence['giftRoute']={'tier':tier,'preserved':before}
        else:
            page.locator(f'[data-result-tab={args.boss}]').tap()
            page.wait_for_selector(f'[data-camp-tab="{args.boss}"][aria-pressed=true]',state='attached')
        page.wait_for_timeout(630)
        page.screenshot(path=out/f'route-{args.boss}.png')
        return
    evidence['first']=inspect(page,'first',out,args.sheet)
    if args.companion or args.duplicate:
        inspect_companion(page,out,evidence['first']['result']['reward'],evidence,args.duplicate)
        return
    resize(page,393,852)
    evidence['repeat']=inspect(page,'repeat',out)
    assert evidence['first']['result']['report']==evidence['repeat']['result']['report']
    page.locator('[data-result-next]').click()
    page.wait_for_selector('[data-select-stage="1-2"][aria-pressed=true]')
    page.locator('[data-select-ch="5"]').click()
    page.locator('[data-select-stage="5-3"]').click()
    evidence['loss']=inspect(page,'loss',out,args.sheet)
    growth=page.locator('[data-result-hero]').first
    hero=growth.get_attribute('data-result-hero')
    growth.click()
    page.wait_for_function("game.screen==='roster'")
    page.wait_for_selector(f'[data-candidate={hero}][aria-pressed=true]',state='attached')
    page.wait_for_selector('[data-book-tab=grow][aria-pressed=true]')
    page.wait_for_timeout(570)
    page.screenshot(path=out/'growth.png')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--name',required=True)
    parser.add_argument('--seed',type=int,default=15041)
    speed=parser.add_mutually_exclusive_group()
    speed.add_argument('--speed',type=int,choices=[1,2,3],default=1)
    speed.add_argument('--fast',action='store_true',help='Alias of --speed 3')
    parser.add_argument('--calm',action='store_true')
    parser.add_argument('--skip',action='store_true')
    parser.add_argument('--sheet',action='store_true',help='Inspect sampled transition frames, never a master')
    routes=parser.add_mutually_exclusive_group()
    routes.add_argument('--endless',metavar='CAST',help='Test long first-clear rewards using a v3_film_cast fixture')
    routes.add_argument('--companion',action='store_true',help='Open the first victory hero and check persistence')
    routes.add_argument('--duplicate',action='store_true',help='Fixture with a pre-owned Wukong')
    routes.add_argument('--boss',choices=['deity','treasure','scroll','formation','companion'],
                        help='Use a level 12 fixture against 1-3 and verify the chosen result action')
    args=parser.parse_args()
    cast=None
    if args.endless:
        if not re.fullmatch('[a-zA-Z0-9_-]+',args.endless):raise ValueError('Unsafe fixture name')
        cast=json.loads((ROOT/'output/v3/films'/args.endless/'cast.json').read_text(encoding='utf-8'))
        if not re.fullmatch('endless-[0-9]+',cast['stage']):raise ValueError('Expected an endless fixture')
        args.seed=cast['seed']
    if not re.fullmatch('[a-zA-Z0-9_-]+',args.name):raise ValueError('Unsafe run name')
    out=ROOT/'output/v3/films'/args.name
    out.mkdir(parents=True)
    evidence={'seed':args.seed,'speed':3 if args.fast else args.speed,'errors':[],'bossFixture':args.boss,
              'calm':args.calm,'skip':args.skip}
    if cast:evidence.update(stage=cast['stage'],fixture=args.endless)
    with source_browser() as (browser,url):
        page=start(browser,url,evidence['speed'],args.seed,evidence['errors'],bool(args.boss),args.calm,args.skip,args.duplicate,cast)
        try:
            run(page,args,out,evidence)
            assert not evidence['errors'],evidence['errors']
        except Exception:
            page.screenshot(path=out/'failed.png')
            raise
        finally:
            (out/'ledger.json').write_text(json.dumps(evidence,ensure_ascii=False,indent=2),'utf-8')
            page.close()
