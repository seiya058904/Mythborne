"""Directed stress rehearsals in one isolated Chrome. Do not read or write a real save.

Use an isolated Vite source server. Starting HP, first-turn speed, rage,
shield and boss intent are arranged. The seven-digit UI test scales attack.
Dodge, counter, drain, deaths, revival and UI timing come from game code.
"""
from pathlib import Path
import argparse
import hashlib
import json
from playwright.sync_api import sync_playwright
from v3_choreography import source_server

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'output/v7/court-extra'

SETUP = """async ({mode,quiet})=>{
 const {buildEndlessStage}=await import('/src/data/campaign.ts');
 const engine=await import('/src/engine/battleEngine.ts'),app=window.__MYTHBORNE__;
 const fallen=mode==='fallen', wide=mode==='million', hundred=mode==='hundred', returning=mode==='rebound';
 const stage=buildEndlessStage(returning?66:68), subject=fallen?'yuhuang':returning?'boss_aobing':'luohou';
 const team=[returning?'kunpeng':subject,'nuwa',...(fallen?['luohou']:['yuhuang']),'guanyin','laojun','ao_bing'];
 const lead=returning?team.length:0, lastCast=lead+(fallen?2:1);
 app.settings.autoPlayCards=false;app.battleAutoPlay=false;
 app.settings.battleSpeed=1;app.settings.reducedMotion=quiet;app.fx.reducedMotion=quiet;
 app.settings.skipUltCutscene=true;
 app.save.formation=team;
 app.save.equippedTreasures=[null,null,null,null];app.save.deckScrolls=[];
 for(const id of team)app.save.roster[id]={id,level:50,stars:5,realm:4,skillLv:5,awakened:true};
 function arrange(s) {
   const players=s.units.filter(u=>u.team==='player'),actor=s.units.find(u=>u.deityId===subject);
   const nuwa=players.find(u=>u.deityId==='nuwa');
   actor.spd=800;actor.rage=100;actor.plannedAction='ultimate';
   if(returning){
      actor.intent={...actor.intent,actionKind:'ultimate',lockType:'free',targetSlots:[],targetUids:[]};
   } else actor.hp=fallen?1:Math.ceil(actor.maxHp*.4);
   if(wide)actor.atk*=24;
   if(mode==='guard'||mode==='partial'){
     if(actor.statuses.some(x=>x.kind==='shield'))throw Error('unexpected starting shield');
     actor.statuses.push({kind:'shield',turns:1,id:'guard',sourceId:actor.uid,value:mode==='guard'?8000:2000,stacks:1});
   }
   if(fallen){nuwa.spd=700;nuwa.rage=100;nuwa.plannedAction='ultimate'}
   return actor;
 }
 const list=[];
 let seed=0;
 for(let n=hundred?3386:3201;n<3401;n++) {
   const {state:s}=engine.createBattleState(stage,app.save,n);
   const actor=arrange(s);
   const r=engine.executeArenaRound(s);
   const head=r.findIndex(x=>x.type==='cast'&&x.casterUid===actor.uid), tail=r.findIndex((x,i)=>i>head&&x.type==='cast');
   const turn=r.slice(head,tail),avoid=turn.some(x=>x.dodged);
   const counters=turn.filter(x=>x.isCounter), damage=turn.filter(x=>x.type==='damage'&&!x.isCounter).reduce((sum,x)=>sum+x.amount,0);
   const heal=turn.filter(x=>x.type==='heal'&&x.sourceUid===actor.uid&&x.targetUid===actor.uid).map(x=>x.amount);
   const revive=r.some(x=>x.revive&&x.targetUid===actor.uid);
   if(n===3201)list.push({kind:turn[0]?.skillName,targets:turn[0]?.targetUids,damage,heal,units:s.units.map(x=>[x.deityId,x.slot,x.awakened,x.maxHp])});
   if(wide?damage>=1e6:fallen?avoid&&revive:hundred?damage>=1e5:returning?avoid&&counters.filter(x=>x.sourceUid.includes('kunpeng')).length===2:avoid&&counters.length>=1&&heal.length===2) {seed=n;break}
 }
 if(!seed)return {failed:true,mode,list};
 const prev=app.battleState;
 app.startBattle(stage,seed);
 const deadline=performance.now()+18000;
 while(!app.battleState||app.battleState===prev||!app.choreo||!app.arrival){
   if(performance.now()>deadline)throw Error('no battle');
   await new Promise(r=>setTimeout(r,20));
 }
 app.arrival.finish();app.battleAutoPlay=false;
 const state=app.battleState,actor=arrange(state);
 app.syncBattleHud();await document.fonts.ready;
 await Promise.all([...app.presentation.brushes.values()].map(el=>el.decode()));
 const bird=state.units.find(u=>u.deityId==='kunpeng');
 const demon=state.units.find(u=>u.team==='player'&&u.deityId==='luohou');
 const initial=state.units.map(({uid,deityId,team,slot,hp,maxHp,atk,spd,rage,awakened,statuses})=>({uid,deityId,team,slot,hp,maxHp,atk,spd,rage,awakened,shield:statuses.find(x=>x.kind==='shield')?.value||0}));
 const target=[...new Set([actor.uid,bird.uid,demon?.uid].filter(Boolean))];
 const trace=window.rx={mode,quiet,stage:stage.id,seed,team,initial,target,actor:actor.uid,bird:bird.uid,events:[],floats:[],frames:[],marks:[],done:false};
 const cb=app.getChoreoCallbacks(false);
 if(!window._rxOriginal)window._rxOriginal={show:cb.onEventPresented,float:cb.onFloatingText};
 const {show,float}=window._rxOriginal;
 let t0=0,casts=0,seq=0,last='',lastEvent=0,progress=0;
 const round=x=>Math.round(x*100)/100;
 const ms=()=>Math.round(performance.now()-t0);
 const visible=(id)=>{
   const u=app.getDisplayUnit(state.units.find(x=>x.uid===id));
   return [u.hp,u.shield,+u.alive,u.rage,u.demonCount??0,u.demonReborn??false]
 };
 const stamp=()=>{
  const a=app.choreo.action;
  return {t:ms(),seq,cast:casts,age:a?round(a.time-a.contactAt):null};
 };
 cb.onEventPresented=ev=>{
    show(ev);
    if(trace.done)return;
    if(ev.type==='cast')casts++;
    const id=ev.targetUid;
    trace.events.push({...stamp(),ev,view:id&&state.units.some(x=>x.uid===id)?visible(id):null});
 };
 cb.onFloatingText=c=>{
   float(c);
   if(!trace.done)trace.floats.push({...stamp(),target:c.targetUid,label:c.label,value:c.value,reveal:c.revealAfter});
 };
 function marker(name){if(casts>lead&&casts<=lastCast&&!trace.marks.includes(name))trace.marks.push(name)}
 function tick(){
   if(trace!==window.rx||trace.done)return;
   seq++;
   const a=app.choreo.action;
   const scroll=document.getElementById('action-scroll');
   const label=scroll?.querySelector('.action-outcome')?.textContent||'';
   const total=scroll?.querySelector('.sum-value strong');
   const sum=scroll?.querySelector('.action-sum')?.textContent||'';
   const current=trace.events.slice(lastEvent).map(x=>x.ev);
   lastEvent=trace.events.length;
   const link=!!app.fx.rebound;
   if(current.some(x=>x.dodged))marker('dodge');
   if(current.some(x=>x.isCounter))marker('counter');
   if(current.some(x=>x.bonusLabel==='逍遥游'))marker('double');
   if(link)marker('link');
   if(current.some(x=>x.type==='heal'&&x.sourceUid===actor.uid))marker('heal');
   if(current.some(x=>x.revive))marker('revive');
   if(current.some(x=>x.type==='death'))marker('death');
   const br=app.choreo.brief;
   if(total&&br?.phase==='recovery'&&br.progress>=.32)marker('total'+casts);
   const words=[...app.fxTextLayer.children].filter(el=>el.style.display!=='none'&&!el.hidden&&Number(el.style.opacity||1)>.28).map(el=>el.textContent);
   const plates=target.map(id=>{
     const el=app.battleUnitDomMap.get(id);
     return [id,+el?.querySelector('.bu-hp-num>span')?.textContent,+el?.querySelector('.bu-hp-fill')?.style.getPropertyValue('--hp'),el?.classList.contains('is-gone'),el?.querySelector('.bu-band')?.textContent,el?.style.display,el?.querySelector('.bu-hp-num em')?.textContent||''];
   });
   const snap={label,sum,words,plates,link};
   const text=JSON.stringify(snap);
   if(text!==last||current.length){
     const lines=el=>{
       if(!el)return;
       // The decorative arc is a second box, not a second line of text.
       if(el.firstChild?.nodeType!==Node.TEXT_NODE)return [];
       const r=document.createRange();r.selectNodeContents(el.firstChild);
       return Array.from(r.getClientRects(),q=>[q.x,q.y,q.width,q.height].map(round));
     };
     const refs=[...app.fxTextLayer.children].filter(el=>target.includes(el.dataset.target)).map(el=>{
       const box=el.getBoundingClientRect(),uid=el.dataset.target;
       const slot=app.battleVisuals.get(uid);
       return [uid,el.textContent,round(box.left+box.width/2),round(box.top+box.height/2),round(slot.baseX),round(slot.baseY)];
     });
     const geometry=[];
     for(const tag of app.fxTextLayer.querySelectorAll('.ft-response')){
       const id=tag.closest('[data-target]')?.dataset.target;
       if(!id||actor.uid!==id||!(tag.dataset.counter||tag.dataset.guard))continue;
       const el=app.battleUnitDomMap.get(id);
       const hp=el?.querySelector('.bu-hp-num');
       if(!hp)continue;
       const b=tag.getBoundingClientRect(), bar=hp.getBoundingClientRect();
       const width=Math.min(b.right,bar.right)-Math.max(b.left,bar.left);
       const height=Math.min(b.bottom,bar.bottom)-Math.max(b.top,bar.top);
       geometry.push({text:tag.textContent,left:round(b.left),right:round(b.right),
           hpOverlap:width>0&&height>0?round(height):0,offscreen:round(Math.max(0,-b.left,b.right-window.innerWidth))});
     }
     trace.frames.push({...stamp(),...snap,views:target.map(visible),wave:br?.revealed,rects:lines(total),visible:!scroll?.hidden,refs,geometry});
     last=text;
   }
   if(casts>lastCast||ms()>(returning?32000:18000)){trace.done=true;return}
   requestAnimationFrame(tick)
 }
 window.rxStart=()=>{
   t0=performance.now();
   app.handleExecuteArena();
   const q=app.choreo.queue;
   let seen=0;
   trace.queue=q.filter(e=>{if(e.type==='cast')seen++;return seen<=lastCast});
   requestAnimationFrame(tick)
 }
 return {subject,seed,stage:stage.id,actor:actor.uid,bird:bird.uid};
}"""

def verify(row):
    """Reconcile presented receipts, HP plate DOM and actual cast totals."""
    mode, actor, bird = row['mode'], row['actor'], row['bird']
    number = 7 if mode == 'rebound' else 1
    frames = [f for f in row['frames'] if f['cast'] == number]
    events = [e for e in row['events'] if e['cast'] == number]
    def damage(e):
        x = e['ev']
        return x['type'] == 'damage' and x['sourceUid'] == actor and not x.get('isCounter')
    direct = [e for e in events if damage(e) and not e['ev'].get('dodged')]
    raw = sum(e['ev']['amount'] for e in direct)
    lost = sum(e['ev']['effective'] for e in direct)
    targets = len(set(e['ev']['targetUid'] for e in direct))
    hits = [e for e in events if e['ev'].get('isCounter') and e['ev']['sourceUid'] == bird]
    dodges = [e for e in events if e['ev'].get('dodged') and e['ev']['targetUid'] == bird]
    life = [e for e in events if e['ev']['type'] == 'heal' and e['ev']['targetUid'] == actor]
    summary = [f for f in frames if f['sum'] and f['visible']]
    bad = list(row['errors'])
    def expect(test, msg):
        if not test:
            bad.append(msg)
    expect(summary and all(f'总伤害{raw:,}' in f['sum'] and f'命中{targets}人' in f['sum']
                           for f in summary), 'cast tally')
    expect(summary and all(len(f['rects']) == 1 for f in summary), 'total wrapped')
    expect(summary and summary[0]['t'] >= max((e['t'] for e in direct), default=0), 'early total')
    check_hp = 0
    for e in events:
        x = e['ev']
        if x['type'] != 'damage':
            continue
        expect(e['view'][:2] == [x['hpAfter'], x['shieldAfter']], 'wrong HP after damage')
        if x['targetUid'] not in row['target']:
            continue
        look = [p for f in frames if e['t'] <= f['t'] <= e['t']+240 for p in f['plates']
                if p[0] == x['targetUid']]
        expect(any(p[1] == x['hpAfter'] and int(p[6].lstrip('+') or 0) == x['shieldAfter']
                   for p in look), 'missing HP plate for ' + x['targetUid'])
        check_hp += 1
    delay = 0
    if hits:
        expect(dodges and dodges[-1]['t'] <= hits[0]['t'], 'counter ahead of dodge')
        expect(len(hits) == (2 if mode == 'rebound' else 1), 'wrong counter count')
        delay = hits[0]['t'] - dodges[0]['t'] if dodges else None
        expect(row['quiet'] or any(f['link'] for f in frames), 'missing return trail')
    elif mode in ('guard', 'partial', 'drain', 'fallen', 'rebound'):
        bad.append('counter missing')
    if mode == 'fallen':
        death = next((e for e in events if e['ev']['type'] == 'death' and e['ev']['targetUid'] == actor), None)
        rise = next((e for e in row['events'] if e['ev'].get('revive') and e['ev']['targetUid'] == actor), None)
        expect(death and rise and death['t'] < rise['t'] and rise['view'][0] == rise['ev']['amount'], 'revival order')
        expect(any(f['cast'] == 2 and f['plates'][0][1] == rise['ev']['amount'] and not f['plates'][0][3]
                   for f in row['frames']) if rise else False, 'revived HP')
        stacks = [e['ev']['demonSoulsAfter'] for e in row['events'] if e['ev'].get('demonSoulsAfter') is not None]
        expect(set(stacks) == {1} and any('魔威1' in p[4] for f in row['frames'] if f['cast'] == 2
                                     for p in f['plates']), 'demon stack')
    boxes = [v for f in frames for v in f.get('geometry', [])]
    if mode in ('guard', 'partial', 'drain') and frames and 'refs' in frames[0]:
        expected = str(sum(x['ev']['amount'] for x in life))
        return_value = str(sum(x['ev']['amount'] or x['ev']['shieldAbsorbed'] for x in hits))
        expect(any(expected in ref[1] and return_value in ref[1]
                   for f in frames for ref in f['refs'] if ref[0] == actor), 'counter text not paired')
        expect(len(direct) + len(dodges) == 6 and len(life) == 2 and hits and
               max(x['seq'] for x in direct + dodges) < life[0]['seq'] < life[1]['seq'] < hits[0]['seq'],
               'expected wave, two drain events, then counter')
        if 'geometry' in frames[0]:
            expect(boxes, 'no anchored response geometry')
            expect(all(v['offscreen'] < 1 for v in boxes), 'counter text outside viewport')
            expect(all(v['hpOverlap'] < 2 for v in boxes), 'counter text over HP')
    if mode == 'guard':
        expect(hits and hits[0]['ev']['amount'] == 0 and hits[0]['ev']['shieldAfter'] > 0, 'full block')
    if mode == 'partial':
        expect(hits and hits[0]['ev']['amount'] > 0 and hits[0]['ev']['shieldAbsorbed'] > 0
               and not hits[0]['ev']['shieldAfter'], 'partial block')
    if mode == 'hundred':
        expect(100000 <= raw < 1000000, 'six-digit stress')
    if mode == 'million':
        expect(1000000 <= raw < 10000000, 'seven-digit stress')
    return dict(raw=raw,effective=lost,targets=targets,absorb=sum(x['ev']['shieldAbsorbed'] for x in hits),
                counter=sum(x['ev']['amount'] for x in hits),checks=check_hp,delayMs=delay,
                timingMs=dict(lastImpact=max((x['t'] for x in direct+dodges),default=None),
                              heals=[x['t'] for x in life],counters=[x['t'] for x in hits]),
                labels=boxes[0] if boxes else None,warnings=bad)


def run(browser, cli, width, height, quiet):
    ctx = browser.new_context(viewport=dict(width=width, height=height), locale='zh-CN',
          is_mobile=width < 600, has_touch=width < 600, service_workers='block', device_scale_factor=1,
          reduced_motion='reduce' if quiet else 'no-preference')
    p = ctx.new_page()
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)[:250]))
    p.set_default_timeout(30000)
    p.goto(cli.url,wait_until='domcontentloaded')
    p.wait_for_function("window.__MYTHBORNE__?.gl?.isReady()&&!document.querySelector('#opening')?.open")
    p.locator('[data-nav=campaign]:visible').first.click()
    p.mouse.move(1,1)
    for mode in cli.cases.split(','):
        key=f'{width}x{height}-{"quiet" if quiet else "full"}-{mode}'
        info=p.evaluate(SETUP,dict(mode=mode,quiet=quiet))
        print(key,info,flush=True)
        if info.get('failed'):
            cli.checks[key] = dict(warnings=['no matching seed'])
            continue
        p.evaluate("window.rxStart")
        caught=[]
        while True:
            p.wait_for_function("n=>rx.marks.length>n||rx.done",arg=len(caught),timeout=40000)
            marks,done=p.evaluate('[rx.marks,rx.done]')
            if done: break
            labels=marks[len(caught):]
            caught=marks
            file=key+'-'+'-'.join(labels)+'.jpg'
            p.screenshot(path=cli.out/file,type='jpeg',quality=91)
        row=p.evaluate('rx')
        row.update(width=width,height=height,errors=list(errors),sources=cli.sources)
        cli.checks[key] = verify(row)
        (cli.out/(key+'.json')).write_text(json.dumps(row,ensure_ascii=False,indent=1),encoding='utf-8')
        print(key,[(e['t'],e['ev'].get('bonusLabel') or e['ev']['type'],e['ev'].get('amount')) for e in row['events'] if e['ev'].get('isCounter') or e['ev'].get('dodged') or e['ev']['type']=='heal'],row['marks'],errors,flush=True)
    ctx.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out',type=Path,default=OUT)
    parser.add_argument('--views',default='1440x810,390x844q,320x568q')
    parser.add_argument('--verify-only',action='store_true',help='Read and check stored frame/event traces')
    parser.add_argument('--cases',default='drain,guard,partial,fallen,million,hundred,rebound')
    args=parser.parse_args()
    args.out.mkdir(exist_ok=True,parents=True)
    args.sources={f:hashlib.sha256((ROOT / 'src' / f).read_bytes()).hexdigest()
        for f in ['ui/battlePresentation.ts','ui/battlePresentation.css','render/choreographer.ts',
                  'ui/battleScroll.ts','ui/battleScroll.css','engine/battleEngine.ts']}
    args.checks={}
    if args.verify_only:
        for path in sorted(args.out.glob('*x*-*.json')):
            args.checks[path.stem] = verify(json.loads(path.read_text(encoding='utf-8')))
    else:
        with source_server() as args.url, sync_playwright() as pw:
            b=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-webgl','--ignore-gpu-blocklist'])
            for s in args.views.split(','):
                run(b,args,*map(int,s.rstrip('q').split('x')),s.endswith('q'))
            b.close()
    if not args.checks:
        raise RuntimeError('No checks found')
    (args.out/'checks.json').write_text(json.dumps(args.checks,ensure_ascii=False,indent=2),encoding='utf8')
    bad={k:x['warnings'] for k,x in args.checks.items() if x['warnings']}
    print(len(args.checks),'cases,',sum(x.get('checks',0) for x in args.checks.values()),'HP and shield checks')
    if bad:
        raise SystemExit(str(bad))
