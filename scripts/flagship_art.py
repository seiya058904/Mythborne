"""Compare production battle sequences and sample their foreground art in fresh Chrome profiles.

From the repo root:
    python -B scripts/flagship_art.py --base output/playwright/flagship/base --web dist --out output/playwright/flagship/art/review

A seeded campaign relay uses the imported save. Single casts use staged teams
and the production battle engine, including the real exclusive-card play.
The 60 Hz clock, GL calls and synchronous readback are for art inspection.
Do not use these runs for wall-clock performance or device FPS.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
from pathlib import Path
from statistics import fmean

from playwright.sync_api import Error as PlaywrightError

from v3_film import local_web, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SKILLS = ('basic', 'ultimate', 'exclusive')
CUES = ('ready', 'leave1', 'rush1', 'drive1', 'flight1', 'hit1', 'after1')
# Only these cases render every action step. The atlas margins and UI are
# outside the raw pushFxQuad area, which can extend beyond the viewport.
COUNTERS = {
    'relay', 'sun_wukong-ultimate-solo', 'sun_wukong-basic-block', 'sun_wukong-basic-shatter',
    'sun_wukong-basic-dodge', 'leizhenzi-ultimate-breach', 'hong_haier-ultimate',
    'nuwa-ultimate', 'guanyin-exclusive-revive', 'ao_bing-ultimate', 'pangu-ultimate',
}
PLATES = {
    'luohou-ultimate': 'drive1', 'hongjun-ultimate': 'drive1', 'fuxi-exclusive': 'drive1',
    'hong_haier-exclusive': 'drive1', 'leizhenzi-ultimate-breach': 'drive1,second',
    'sun_wukong-ultimate-solo': 'rush2,drive3,after3', 'sun_wukong-basic-block': 'after1',
    'sun_wukong-basic-shatter': 'after1', 'sun_wukong-basic-dodge': 'after1',
    'ao_bing-ultimate': 'flight1', 'hong_haier-ultimate': 'drive1,wave',
    'guanyin-basic': 'leave1', 'guanyin-exclusive-revive': 'drive1,second',
    'laojun-exclusive': 'drive1', 'nuwa-ultimate': 'drive1',
    'pangu-basic': 'drive1', 'xingtian-basic': 'hit1', 'leizhenzi-exclusive': 'flight1',
    'nezha-basic': 'hit1', 'wen_zhong-exclusive': 'leave1', 'baize-exclusive': 'drive1',
}

# Measure changes in the scene FBO around the painted eye line before and
# after submitOverlayFx in the SAME pose. Includes illumination and misses
# DOM overlays. The ellipse is approximate (no per-pixel pose warp).
INSTRUMENT = r"""heads=>{
  const g=a.gl, gl=g.gl, draw=g.drawCards.bind(g), overlay=a.fx.submitOverlayFx.bind(a.fx);
  a.loop=()=>{};
  window.initial=structuredClone(a.save);
  window.stage=structuredClone(a.battleStage);
  const cb=a.getChoreoCallbacks(false), dispatch=cb.onEventDispatched;
  cb.onEventDispatched=ev=>{run.events.push([run.tick,structuredClone(ev)]);return dispatch(ev)};

  for(const name of ['drawArrays','drawArraysInstanced','drawElements','drawElementsInstanced']){
    const fn=gl[name].bind(gl);
    gl[name]=(...args)=>{run.draws++;return fn(...args)};
  }
  const quad=g.pushFxQuad.bind(g);
  g.pushFxQuad=(x,y,w,h,col,rot,mode,seed,pw,add)=>{
    if(![x,y,w,h,...col,rot,mode,seed,pw].every(Number.isFinite))throw Error('Invalid FX quad '+mode);
    run.quads++;
    run.area+=Math.abs(w*h);
    return quad(x,y,w,h,col,rot,mode,seed,pw,add);
  };
  let caster;
  g.drawCards=(cards,...rest)=>{
    caster=cards.find(c=>c.id===a.choreo.actingUid);
    return draw(cards,...rest);
  };
  a.fx.submitOverlayFx=(...args)=>{
    if(!run.probe||!caster)return overlay(...args);
    const c=caster;
    const [x,y,r]=heads[c.artId]||heads[c.artId.replace('_awakened','')];
    // 192 x 224 artwork seated in the 108 x 136 card, then projected
    // using CARD_VS. The card positions already include camera motion.
    const scale=1+c.lift*.08;
    const lx=((x*.5+6)/108-.5)*c.w*scale, ly=((y*.5+6)/136-.5)*c.h*scale;
    const cr=Math.cos(c.roll),sr=Math.sin(c.roll),u=lx*cr-ly*sr,v=lx*sr+ly*cr;
    const tx=c.tiltX+c.flip,sx=Math.sin(tx),sy=Math.sin(c.tiltY),cy=Math.cos(c.tiltY);
    const z=v*sy-u*sx*cy, p=Math.max(780,c.w*4.4), perspective=p/Math.max(p-z,60);
    const ux=c.x+u*Math.cos(tx)*perspective,uy=c.y+(v*cy+u*sx*sy)*perspective;
    const rx=c.w*r*scale*.675/216, ry=c.h*r*scale*.491/272;
    const vp=gl.getParameter(gl.VIEWPORT),dx=vp[2]/g.width,dy=vp[3]/g.height;
    const w=Math.max(2,Math.round(rx*2*dx)), h=Math.max(2,Math.round(ry*2*dy));
    const xx=Math.round((ux-rx)*dx), yy=Math.round(vp[3]-(uy+ry)*dy);
    const read=()=>{
      const bytes=new Uint8Array(w*h*4);
      gl.readPixels(xx,yy,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
      return bytes;
    };
    const pre=read(),result=overlay(...args),post=read();
    let high=0,total=0;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      if(((i+.5)/w-.5)**2+((j+.5)/h-.5)**2>.25)continue;
      const o=4*(i+j*w),dr=post[o]-pre[o],dg=post[o+1]-pre[o+1],db=post[o+2]-pre[o+2];
      total++;
      if(dr*dr*.299+dg*dg*.587+db*db*.114>54*54)high++;
    }
    run.share=high/total;
    return result;
  };
  window.run={};
}"""

PREPARE = r"""async ([profile,slot])=>{
  let rnd=85940313;
  Math.random=()=>((rnd=Math.imul(rnd,1664525)+1013904223>>>0)/4294967296);
  a.time=a.portraitTime=3;
  a.battleTime=a.ambientTimer=0;
  window.run={tick:0,seen:new Set(),actions:[],events:[],poses:[],frames:[]};
  if(profile==='relay'){
    for(const u of a.battleState.units)if(u.team==='player'){
      u.rage=100;u.plannedAction='ultimate';u.hp=Math.floor(u.maxHp*.81);
    }
    return;
  }
  const [id,kind,flavor]=profile.split('-');
  a.save.roster=structuredClone(initial.roster);
  const team=['zhu_bajie','baize','jiang_ziya','sha_wujing','leizhenzi','yunxiao'].filter(x=>x!==id);
  team.splice(1,0,id);
  [team[1],team[slot]]=[team[slot],team[1]];
  a.save.formation=team.slice(0,6);
  a.save.deckScrolls=[];
  a.save.equippedTreasures=[null,null,null];
  for(const name of a.save.formation){
    const lead=id===name;
    a.save.roster[name]={id:name,level:lead?40:14,xp:0,stars:lead?5:2,shards:0,
      realm:lead?4:1,skillLv:lead?5:2,awakened:lead};
  }
  const foes=flavor==='dodge'?['kunpeng']:flavor==='solo'?['enemy_yaksha']:
    ['enemy_yaksha','enemy_fire_demon','enemy_thunder_warden','enemy_fox_spirit','enemy_yaksha','enemy_sky_guard'];
  const plan={...stage,enemyArrayId:undefined,enemies:foes.map((deityId,i)=>({
    deityId,slot:[4,3,5,1,0,2][i],level:15,hpMult:24,atkMult:.8,isBoss:false,bossPhases:1,
  }))};
  // The next staged team can need paintings the previous battle released.
  await a.gl.battleAssetsReady;
  realLaunch(plan,2719);
  a.battleAutoPlay=false;
  a.arrival.finish();
  const s=a.battleState, hero=s.units.find(u=>u.deityId===id&&u.team==='player');
  if(!hero)throw Error('Missing '+id);
  if(kind==='exclusive'){
    const i=s.drawPile.findIndex(c=>c.sourceId===id);
    if(i>=0)[s.hand[0],s.drawPile[i]]=[s.drawPile[i],s.hand[0]];
    const card=s.hand.find(c=>c.sourceId===id);
    s.spirit=6;
    a.handlePlayCard(card.uid);
    if(!a.choreo.isBusy())throw Error('Card rejected '+id);
    a.choreo.flushRemaining(a.battleVisuals,s,a.makeChoreoCallbacks());
    a.presentationSnap=null;
  }
  Object.assign(hero,{spd:600,rage:kind==='ultimate'?100:0,plannedAction:kind});
  const shield={shatter:50,breach:7000,block:100000}[flavor];
  for(const u of s.units){
    if(u.team==='player')u.hp=Math.ceil(u.maxHp*.54);
    else if(flavor==='dodge')u.spd=300;
    else if(shield)u.statuses.push({kind:'shield',value:shield,turns:2,stacks:1,sourceId:u.uid});
  }
  if(flavor==='revive'){
    const u=s.units.find(u=>u.team==='player'&&u!==hero);
    u.hp=0;u.alive=false;a.battleVisuals.get(u.uid).dissolve=1;
  }
  a.syncBattleHud();
  await Promise.all([...a.presentation.brushes.values()].map(el=>el.decode()));
  await document.fonts.ready;
  a.handleExecuteArena();
  if(!a.choreo.isBusy())throw Error('Arena not started');
}"""

STEP = r"""([profile,marks,pictures,every])=>{
  const relay=profile==='relay', steps=relay?6:1, [id,kind]=profile.split('-');
  const k=a.choreo,dt=1/60, r=run;
  while(r.tick<6400){
    r.tick++;
    a.time+=dt;
    if(!k.hitstopTimer)a.portraitTime+=dt;
    a.updateState(dt,performance.now());
    const f=a.fx.actionFrame,b=f?.action;
    if(!b){
      if(r.actions.length===steps)break;
      continue;
    }
    if(b!==r.previous){
      if(r.actions.length===steps)break;
      if(!relay&&(b.cast.deityId!==id||b.cast.skillKind!==kind)){
        if(r.tick>410)throw Error('Unexpected cast '+JSON.stringify(b.cast)+' expected '+profile);
        continue;
      }
      r.previous=b;
      r.actions.push([r.tick,b.cast,b.hits]);
    }
    const age=Math.round((b.time-b.contactAt)*1000), n=1+b.index;
    const cue=k.activeBanner?.casterUid?'title':b.phase==='approach'?
      f.launch>=.93?'flight'+n:f.launch>=.77?'drive'+n:f.launch>=.54?'rush'+n:
      f.launch>=.25?'leave'+n:f.windup>=.88?'ready':'start':
      age>=460?'second':age>=260?'wave':age>=180?'flare'+n:age>=80?'after'+n:'hit'+n;
    const fresh=!r.seen.has(cue);
    r.seen.add(cue);
    r.probe=fresh&&marks.includes(cue);
    const shot=fresh&&pictures.includes(cue);
    if(!every&&!r.probe&&!shot)continue;
    r.draws=r.quads=r.area=0;
    r.share=null;
    a.renderWebGL();
    const g=a.gl,err=g.gl.getError();
    if(err)throw Error('WebGL '+err+' in '+profile);
    if(r.probe){
      if(!Number.isFinite(r.share))throw Error('No eye-line sample '+profile+' '+cue);
      r.poses.push([r.tick,cue,r.share]);
    }
    if(every)r.frames.push([r.tick,r.draws,r.quads,r.area/(g.width*g.height),a.fx.particles.length]);
    if(shot)return cue;
  }
  if(r.actions.length!==steps||r.tick>=6400)throw Error('Incomplete sequence '+profile);
  // Fail if a changed seed, formation or save no longer exercises the
  // intended response, even if both builds agree with one another.
  const hits=r.actions[0][2], flavor=profile.split('-')[2];
  const block=h=>h.shieldAbsorbed>0&&h.shieldAfter>0&&h.amount===0;
  const shatter=h=>h.shieldAbsorbed>0&&h.shieldAfter===0&&h.amount>0;
  if(relay&&!r.actions.every(([,cast])=>cast.skillKind==='ultimate')||
     flavor==='dodge'&&!hits.some(h=>h.dodged)||
     flavor==='block'&&!hits.some(block)||
     flavor==='shatter'&&!hits.some(shatter)||
     flavor==='solo'&&(hits.length!==3||new Set(hits.map(h=>h.targetUid)).size!==1)||
     flavor==='revive'&&!r.events.some(([,e])=>e.type==='heal'&&e.revive)||
     flavor==='breach'&&!hits.some((h,i)=>i&&shatter(h)&&block(hits[i-1])&&hits[i-1].targetUid===h.targetUid)){
    throw Error('Unexpected outcome '+profile);
  }
  return null;
}"""

def enter(page, url, mobile, quality):
    def click(selector):
        element = page.locator(selector+':visible').first
        (element.tap if mobile else element.click)()

    settings = dict(quality='low' if quality=='low' else 'high', reducedMotion=quality=='calm',
                    battleSpeed=1, skipUltCutscene=False, autoPlayCards=False)
    page.add_init_script(f"localStorage.setItem('mythborne_settings_v1',JSON.stringify({json.dumps(settings)}))")
    page.goto(url, wait_until='domcontentloaded')
    page.wait_for_function('window.__MYTHBORNE__?.gl?.isReady()&&!document.querySelector("#opening").open')
    click('[data-open-modal=settings]')
    click('[data-manage]')
    if '空白存档' not in page.locator('.profile').nth(1).inner_text():
        raise RuntimeError('Expected an empty second slot')
    with page.expect_file_chooser() as chooser:
        click('[data-import="1"]')
    chooser.value.set_files(ROOT/'docs/Mythborne-V5-Endgame.json')
    click('[data-accept]')
    page.wait_for_function('__MYTHBORNE__.save.slotIndex===1')
    click('[data-nav=campaign]')
    page.wait_for_function('__MYTHBORNE__.presentation && __MYTHBORNE__.gl.battleAssetsLoaded')
    page.evaluate("""()=>{
      const a=window.a=__MYTHBORNE__;
      window.realLaunch=a.startBattle.bind(a);
      a.startBattle=stage=>realLaunch(stage,3201);
      a.battleAutoPlay=false;
    }""")
    click('#btn-launch-battle')
    page.wait_for_function("a.screen==='battle'&&!a.arrival.active&&!a.choreo.isBusy()")
    return click


def visit(pw, name, web, size, profiles, heads, args):
    width, height = map(int, size.split('x'))
    mobile = width < 1000
    dest = args.out/size/name
    samples, errors = {}, []
    with local_web(web.resolve()) as origin:
        browser = pw.chromium.launch(channel='chrome', args=['--enable-webgl','--ignore-gpu-blocklist','--mute-audio'])
        try:
            page = browser.new_page(viewport=dict(width=width,height=height), device_scale_factor=args.dpr,
                                    locale='zh-CN', is_mobile=mobile, has_touch=mobile)
            page.set_default_timeout(60000)
            page.on('pageerror', lambda err:errors.append(str(err)))
            page.on('response', lambda resp:errors.append(resp.url) if resp.status>=400 else None)
            page.on('console', lambda item:errors.append(item.text[:180]) if item.type=='error' else None)
            click = enter(page, origin, mobile, args.quality)
            page.evaluate(INSTRUMENT, heads)
            device = dict(chrome=browser.version, renderer=page.evaluate('a.gl.gpuRenderer'))
            for i, profile in enumerate(profiles, start=1):
                page.evaluate(PREPARE, [profile,args.slot])
                if profile=='relay':
                    click('#btn-execute-arena')
                pictures = PLATES[profile].split(',') if profile in PLATES and not args.no_shots else []
                if pictures:
                    # Let the imported hand leave the DOM before a stepped screenshot.
                    page.wait_for_timeout(375)
                marks = CUES if profile.count('-')==1 else []
                params = [profile,marks,pictures,profile in COUNTERS and not args.no_counters]
                captured = []
                while cue:=page.evaluate(STEP,params):
                    # The battle clock is paused. Give the current HUD
                    # opacity transitions (up to 200 ms) time to settle.
                    page.wait_for_timeout(215)
                    page.screenshot(path=dest/f'{profile}-{cue}.png')
                    captured.append(cue)
                if set(captured)!=set(pictures):
                    raise RuntimeError(f'Missing {profile} frames: {set(pictures).difference(captured)}')
                sample = page.evaluate("""()=>{
                  const {tick,actions,events,poses,frames}=run;
                  return {tick,actions,events,poses,frames,tier:a.gl.qualityTier,calm:!!a.fx.reducedMotion};
                }""")
                if page.get_by_text('其他页面已更新存档',exact=False).count() or errors:
                    raise RuntimeError(f'{name} {profile} {errors or "slot conflict"}')
                if not sample['events'] or marks and not sample['poses'] or params[-1] and not sample['frames']:
                    raise RuntimeError(f'No observations for {profile}')
                if sample['tier']!=('low' if args.quality=='low' else 'high') or sample['calm']!=(args.quality=='calm'):
                    raise RuntimeError(f"Unexpected settings for {profile}: {sample['tier']} calm={sample['calm']}")
                samples[profile] = sample
                if i%16==0 or i==len(profiles):
                    print(name,size,f'{i}/{len(profiles)}',flush=True)
            return samples, device
        finally:
            browser.close()


def collect(*args):
    # The OS occasionally gives the loopback server a port reserved by
    # Chrome (e.g. 6697). Restart with a fresh OS-assigned port once.
    try:
        return visit(*args)
    except PlaywrightError as error:
        if 'ERR_UNSAFE_PORT' not in str(error):
            raise
    return visit(*args)


def metrics(rows):
    return {key:[round(fmean(col),3),round(max(col),3)]
            for key,col in zip(['draws','fxQuads','quadArea','particles'],list(zip(*rows))[1:])}


def compare(before, after):
    mismatches, costs, scores, groups = {}, {}, {}, {}
    for profile, old in before.items():
        new = after[profile]
        changes = [key for key in ['actions','events','tick','tier','calm'] if old[key]!=new[key]]
        for k,fields in [('poses',2),('frames',1)]:
            if [x[:fields] for x in old[k]]!=[x[:fields] for x in new[k]]:
                changes.append(k)
        if changes:
            mismatches[profile]=changes
        if old['frames'] and new['frames']:
            costs[profile]=dict(n=len(old['frames']), base=metrics(old['frames']), candidate=metrics(new['frames']))
        if old['poses'] and new['poses']:
            group = 'basic' if profile.endswith('-basic') else 'ultimate+exclusive'
            pair = [[p[2] for p in s['poses']] for s in [old,new]]
            scores[profile] = [len(pair[0]), *(round(fmean(x),5) for x in pair), *(round(max(x),5) for x in pair)]
            groups.setdefault(group,[]).append(pair)
    summary={}
    for group, pairs in groups.items():
        values = [[v for pair in pairs for v in pair[i]] for i in range(2)]
        summary[group] = dict(casts=len(pairs), samples=len(values[0]), mean=[round(fmean(v),5) for v in values],
                              castsAbove35=[sum(fmean(pair[i])>.35 for pair in pairs) for i in range(2)])
    return dict(scenarios=len(before), events=sum(len(sample['events']) for sample in before.values()),
                mismatches=mismatches, eyeLine=summary, scores=scores, costs=costs)


def fingerprint(web):
    h=hashlib.sha256()
    for path in [web/'index.html',*sorted((web/'assets').glob('*.js')),*sorted((web/'assets').glob('*.css'))]:
        h.update(path.read_bytes())
    return h.hexdigest()


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    for arg in ['--base','--web','--out']:
        parser.add_argument(arg, type=Path, required=True)
    parser.add_argument('--sizes',default='390x844,1280x720')
    parser.add_argument('--slot',type=int,choices=range(6),default=1)
    parser.add_argument('--quality',choices=('high','low','calm'),default='high')
    parser.add_argument('--profiles',help='Comma-separated subset, e.g. guanyin-basic,ao_bing-ultimate')
    parser.add_argument('--dpr',type=float,default=1)
    parser.add_argument('--no-shots',action='store_true')
    parser.add_argument('--no-counters',action='store_true')
    args=parser.parse_args()
    source=(ROOT/'src/render/portraitRig.ts').read_text(encoding='utf8')
    heads={key:list(map(int,(x,y,r))) for key,x,y,r in
           re.findall(r'^\s*(\w+):\s*bind\(\[(\d+),(\d+),(\d+)\],',source,flags=re.M)}
    names=[key for key in heads if not key.startswith(('boss_','enemy_')) and not key.endswith('_awakened')]
    if len(names)!=32 or not all(name+'_awakened' in heads for name in names):
        raise RuntimeError('Review the current roster and portrait landmarks')
    profiles=['relay',*[name+'-'+action for action in SKILLS for name in names]]
    profiles.extend(sorted(COUNTERS.difference(profiles)))
    if args.profiles:
        subset=set(args.profiles.split(','))
        if subset.difference(profiles):
            parser.error('Unknown profiles: '+str(subset.difference(profiles)))
        profiles=[p for p in profiles if p in subset]
    data=dict(builds=[fingerprint(w) for w in (args.base,args.web)],quality=args.quality,
              sha256='index.html, then assets/*.js, then assets/*.css in sorted order',
              dpr=args.dpr,slot=args.slot,marks=CUES,views={},
              method='Fixed 60 Hz update steps. 3201 relay, 2719 staged rosters. Pairs are base and candidate.',
              eyeLine='Mean fraction of the eye ellipse changed by foreground FX with RGB RMS >54/255. Includes light.',
              scores='[pose count, base mean, candidate mean, base max, candidate max]',
              costs='[mean, peak] per rendered action step. quadArea sums abs(w*h)/viewport from pushFxQuad. No FPS.')
    args.out.mkdir(parents=True,exist_ok=False)
    with sync_playwright() as pw:
        for size in args.sizes.split(','):
            old,device=collect(pw,'base',args.base,size,profiles,heads,args)
            new,current=collect(pw,'candidate',args.web,size,profiles,heads,args)
            if current!=device:
                raise RuntimeError('Browser or GPU changed between builds')
            data.update(device)
            view=data['views'][size]=compare(old,new)
            view['picturesPerBuild']=len(list((args.out/size/'candidate').glob('*.png')))
            print(size,view['eyeLine'],view['mismatches'],flush=True)
            (args.out/'summary.json').write_text(json.dumps(data,ensure_ascii=False,indent=1),encoding='utf8')
    if any(v['mismatches'] for v in data['views'].values()):
        raise SystemExit('Review event or pose mismatches in summary.json')


if __name__=='__main__':
    main()
