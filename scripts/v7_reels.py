"""Record the real clock and game mix in an isolated, directed first-turn rehearsal.
No timing substitution or injected hits. Stat comparisons belong to the simulation, not these clips.
"""
from pathlib import Path
import argparse, json, subprocess
from v3_choreography import source_server, sync_playwright, ROOT
from v3_film import CODECS

DIRECT = """async () => {
  const {DEITIES,PLAYABLE_DEITY_IDS:ids}=await import('/src/data/deities.ts');
  const {buildEndlessStage}=await import('/src/data/campaign.ts');
  const a=window.__MYTHBORNE__, stage=buildEndlessStage(20);
  window.direct=async ({id,kind,awakened})=>{
    a.settings.autoPlayCards=false; a.battleAutoPlay=false;
    a.save.formation=['sha_wujing','pangu','zhu_bajie','nuwa','guanyin','laojun','baize']
      .filter(x=>x!==id).slice(0,5);
    a.save.formation.splice(1,0,id);
    for(const x of a.save.formation)a.save.roster[x]={id:x,level:50,stars:5,realm:4,skillLv:5,awakened:x===id&&awakened};
    a.save.equippedTreasures=[null,null,null,null]; a.save.deckScrolls=[];
    const previous=a.battleState;
    a.startBattle(stage,3201);
    const deadline=performance.now()+18000;
    while(!a.battleState||a.battleState===previous||!a.choreo||!a.arrival){
      if(performance.now()>deadline)throw Error('battle entry timeout');
      await new Promise(r=>setTimeout(r,25));
    }
    a.battleAutoPlay=false;
    a.arrival.finish();
    const s=a.battleState, actor=s.units.find(u=>u.team==='player'&&u.deityId===id);
    for(const u of s.units)if(u.team==='player')u.hp=Math.ceil(u.maxHp*(.39+u.slot*.075));
    actor.spd=600; actor.rage=kind==='ultimate'?100:0; actor.plannedAction=kind;
    if(kind==='exclusive'){
      const i=s.drawPile.findIndex(c=>c.sourceId===id);
      if(i>=0)[s.hand[0],s.drawPile[i]]=[s.drawPile[i],s.hand[0]];
      const card=s.hand.find(c=>c.sourceId===id);
      a.handlePlayCard(card.uid);
      if(!a.choreo.isBusy())throw Error('card rejected '+id);
      a.choreo.flushRemaining(a.battleVisuals,s,a.makeChoreoCallbacks());
      a.presentationSnap=null;
    }
    a.syncBattleHud();
    await Promise.all([...a.presentation.brushes.values()].map(el=>el.decode()));
    await document.fonts.ready;
    return {hero:DEITIES[id].name,stage:stage.id,awakened:!!actor.awakened};
  };
  window.roll=async spec=>{
    let cast,seen=false,banner=false,at=0,wait=performance.now();
    film.start();
    // Chrome's tab encoder may pause briefly while requesting its first keyframe.
    // Warm it on the planning hand, leaving the entire cast untouched.
    await new Promise(r=>setTimeout(r,1050));
    a.handleExecuteArena();
    const queue=[...a.choreo.queue], start=queue.findIndex(e=>e.type==='cast');
    const end=queue.findIndex((e,i)=>i>start&&e.type==='cast'&&e.casterUid!==queue[start].casterUid);
    if(start<0||queue[start].deityId!==spec.id||queue[start].skillKind!==spec.kind)throw Error('unexpected first cast '+JSON.stringify(queue[start]));
    while(performance.now()-wait<22000){
      await new Promise(requestAnimationFrame);
      const c=a.choreo.action?.cast;
      if(c&&c.deityId===spec.id&&c.skillKind===spec.kind) {
        if(!seen)at=performance.now();
        cast=c;seen=true;
        if(a.choreo.activeBanner)banner=true;
      }else if(seen&&(!c||c!==cast))break;
    }
    if(!seen||performance.now()-wait>22000||(!banner&&spec.kind!=='basic'))throw Error('incomplete '+spec.id);
    const log=await film.finish();
    return {log,cast,events:queue.slice(start,end<0?queue.length:end),length:performance.now()-at};
  };
  return Object.fromEntries(ids.map(id=>[id,DEITIES[id].name]));
}"""

def take(b,url,out,mode,tasks):
    tall=mode=='tall'
    w,h,dpr=(390,844,2) if tall else (1440,810,1)
    con=b.new_context(viewport=dict(width=w,height=h),device_scale_factor=dpr,
                      is_mobile=tall,has_touch=tall,locale='zh-CN',service_workers='block')
    p=con.new_page()
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    p.set_default_timeout(35000)
    try:
        p.goto(url,wait_until='domcontentloaded')
        p.wait_for_function("window.__MYTHBORNE__?.gl?.isReady()&&!document.querySelector('#opening')?.open")
        p.locator('[data-open-modal=settings]:visible').first.click()
        p.locator('[data-close-modal]:visible').first.click()
        p.locator('[data-nav=campaign]:visible').first.click()
        p.wait_for_function("window.__MYTHBORNE__.sound.getBgmMode()==='audio'&&window.__MYTHBORNE__.sound.buffers.size>=24")
        p.mouse.move(1,1)
        names=p.evaluate(DIRECT)
        assert len(names)==32
        if not (out/'names.json').exists():
            (out/'names.json').write_text(json.dumps(names,ensure_ascii=False,indent=1),encoding='utf8')
        capture=(ROOT/'scripts/v3_film_capture.js').read_text(encoding='utf8')
        init="async cfg=>(await ("+capture+")(cfg)).supported"
        for i,(hero,form,kind) in enumerate(tasks):
            key=f'{hero}-{form}-{kind}-{mode}'
            spec=dict(id=hero,kind=kind,awakened=bool(form))
            case=p.evaluate('window.direct',spec)
            assert case['awakened']==bool(form)
            assert p.evaluate(init,dict(seed=3201,stage=case['stage'],width=w*dpr,height=h*dpr,fps=60,directed=True,
                                        codec=CODECS['mp4'],bitrate=10_000_000,probe=False))
            p.evaluate('() => film.acquire()')
            if not i:p.evaluate('() => film.prime()')
            p.wait_for_timeout(300)
            with p.expect_download(timeout=33000) as dl:
                result=p.evaluate('window.roll',spec)
            log=result['log']
            assert dl.value.url.startswith('blob:'+url) and dl.value.suggested_filename=='master.mp4'
            target=out/(key+'.mp4')
            dl.value.save_as(target)
            gaps=[b[1]-a[1] for a,b in zip(log['frames'],log['frames'][1:]) if a[0]>log['recording']]
            assert not errors and not log['errors'] and not log['battle']['glError'],(errors,log['errors'])
            tracks=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries',
              'stream=codec_type,codec_name,width,height,avg_frame_rate','-of','json',str(target)]))['streams']
            assert {s['codec_type'] for s in tracks}=={'audio','video'}
            vs=next(s for s in tracks if s['codec_type']=='video')
            assert vs['width']==w*dpr and vs['height']==h*dpr
            num,den=map(int,vs['avg_frame_rate'].split('/'))
            hz=round(num/den,1)
            print(key,case['hero'],result['cast']['skillName'],round(log['duration']),hz,round(max(gaps)),errors,flush=True)
            subprocess.run(['ffmpeg','-loglevel','error','-threads','2','-y','-ss','1.27' if kind=='basic' else '2.0',
               '-i',str(target),'-frames:v','1','-vf','scale=512:-2' if not tall else 'scale=300:-2',
               '-q:v','3',str(out/(key+'.jpg'))],check=True)
            result.update(case,**spec,mode=mode,hz=hz,gap=max(gaps),tracks=tracks)
            f=out/(key+'.json')
            f.with_suffix('.part').write_text(json.dumps(result,ensure_ascii=False),encoding='utf8')
            f.with_suffix('.part').replace(f)
    finally:
        con.close()

if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('out',type=Path)
    cli.add_argument('--heroes',default='')
    cli.add_argument('--forms',default='1,0')
    cli.add_argument('--modes',default='wide,tall')
    cli.add_argument('--skills',default='ultimate,exclusive,basic')
    opt=cli.parse_args()
    opt.out.mkdir(parents=True,exist_ok=True)
    studies=json.loads((ROOT/'src/render/studies.json').read_text(encoding='utf8'))
    first=['pangu','zhu_bajie','nuwa','sun_wukong','tongtian','yuanshi','laojun','nezha','yang_jian','leizhenzi']
    heroes=opt.heroes.split(',') if opt.heroes else list(dict.fromkeys(first+[k for k in studies if k+'_awakened' in studies and not k.startswith('boss_')]))
    with source_server() as url,sync_playwright() as pw:
        b=pw.chromium.launch(channel='chrome',args=['--enable-webgl','--ignore-gpu-blocklist','--auto-accept-this-tab-capture'])
        try:
            for form in map(int,opt.forms.split(',')):
                for group in range(0,len(heroes),4):
                    for mode in opt.modes.split(','):
                        rows=[(hero,form,kind) for hero in heroes[group:group+4] for kind in opt.skills.split(',')
                              if not (opt.out/f'{hero}-{form}-{kind}-{mode}.json').is_file()]
                        if rows:take(b,url,opt.out,mode,rows)
        finally:
            b.close()
