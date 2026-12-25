"""Sample actual DOM + WebGL from a private Chrome context. No player save or real-time FPS claims.
Use --frames to keep every 60 Hz simulation tick for single stepping. --root can
point to a local archive of the same project for the matching reference run.
"""
import argparse
import json
from pathlib import Path

import v3_choreography as harness
from v3_choreography_keyframes import CALLOUTS, overlaps

TICK = r"""p => {
  const a=window.__MYTHBORNE__, k=a.choreo, fx=a.fx, s=window.exam;
  while (s.tick<1800 && (k.isBusy() || p.relic && fx.treasureManifests.length ||
      p.scroll && (s.tick<59 || fx.tablets?.length))) {
    s.tick++;
    a.time+=1/60;
    if(k.hitstopTimer<=0) a.portraitTime+=1/60;
    a.updateState(1/60);
    const f=fx.actionFrame, m=f?.action, b=k.activeBanner;
    const events=motionEvents(), last=events.at(-1);
    let cue='';
    if (p.guard) {
      const flip=fx.props.find(x=>x.turnover);
      if(flip) {
        s.active=true;
        const t=flip.t/flip.life;
        cue=t>.732?'wake':t>.541?'rescue':t>.343?'seal':t>.203?'turn':t>.091?'reveal':'';
      } else if(s.active) break;
    } else if (p.relic || p.scroll) {
      const r=fx.treasureManifests[0];
      if (r) {
        const t=r.t/r.contact;
        cue=t>=1.15?'wake':t>=1?'contact':t>.82?'flight':t>.5?'charge':t>.2?'summon':'';
      } else if (p.scroll) {
        const spell=fx.tablets?.[0];
        if(spell && spell.t>=spell.contact)cue='contact';
        if (s.tick%11===1 && (!cue || s.labels.has(cue))) cue='scroll'+Math.floor(s.tick/11);
      }
    } else {
      if (m && m.cast.deityId===p.id && m.cast.skillKind===p.kind) s.active=true;
      if (!s.active) continue;
      if (!m || m.cast.deityId!==p.id || m.cast.skillKind!==p.kind) break;
      const n=m.index+1, delta=m.time-m.contactAt;
      if (b?.casterUid) {
        const t=1-b.timer/b.maxTimer;
        cue=t>=.88?'exit':t>=.77?'close':t>=.681?'loose':t>=.62?'quick':
          t>=.53?'cut':t>=.28?'intro':t>=.148?'open':'';
      } else if (m.phase==='approach') {
        cue=f.launch>=.87?'swing'+n:f.launch>=.7?'drive'+n:f.launch>=.48?'rush'+n:
          f.launch>=.31?'leap'+n:f.launch>=.26?'pass'+n:f.launch>.11?'release'+n:
          f.windup>.9?'ready':f.windup>.4?'rise':'';
      } else {
        cue=m.last&&f.recover>.65?'recover':m.last&&delta>=.26?'wave':delta>=.109?'after'+n:'hit'+n;
      }
    }
    const fresh=cue&&!s.labels.has(cue);
    if(fresh) s.labels.add(cue);
    const keep=p.frames || (fresh && (p.guard || p.cues.includes(cue) || p.cues.includes('all') ||
      p.cues.includes('hits') && /^hit/.test(cue) || p.cues.includes('scroll') && cue.startsWith('scroll') ||
      m?.last && p.cues.includes('final') && /^after/.test(cue)));
    if(!keep) continue;
    a.renderWebGL();
    let title;
    if(fresh && cue==='cut'){
      const host=document.querySelector('#cinematic-banner-host .cut-in');
      const letters=Array.from(host?.querySelectorAll('.cut-title span') || []);
      const expected=b.title.replace(/[【】]/g,'').trim();
      const measured=letters.map(el=>el.textContent).join('');
      const live=!!host?.classList.contains('cinema');
      const id=p.id+(b.awakened || p.id==='boss_luohou' && b.bossPhase===2?'_awakened':'');
      const ready=live && a.gl.textures.has('oath/'+id);
      const escaped=letters.filter(el=>{
        const r=el.getBoundingClientRect(), st=getComputedStyle(el);
        return r.left<0 || r.top<0 || r.bottom>a.gl.height || r.right>a.gl.width ||
          st.color==='rgba(0, 0, 0, 0)' || parseFloat(st.fontSize)<13;
      });
      title={expected,measured,id,live,ready,escaped:escaped.map(el=>el.textContent)};
      if(live && (!ready || measured!==expected || escaped.length))throw Error(JSON.stringify(title));
    }
    return {tick:s.tick,cue:fresh?cue:'',title,time:m?.time,phase:m?.phase,n:m?.index,events:events.length,
      target:f?.sweepTarget,launch:f?.launch,windup:f?.windup,kind:last?.type,gl:a.gl.gl.getError()};
  }
  if(s.tick>=1800) throw Error('sequence timeout');
  return null;
}"""

def play(page, out, p):
    page.evaluate("window.exam={tick:0,labels:new Set()};void 0")
    page.evaluate('window.prepare', p)
    page.evaluate("""async () => { const a=window.__MYTHBORNE__;
      await Promise.all([...a.presentation.brushes.values()].map(el=>el.decode()));
      await document.fonts.ready;
    }""")
    frames = []
    while (row := page.evaluate(TICK, p)):
        if row['gl']:
            raise RuntimeError((p, row))
        name = f"{p['name']}-{row['tick']:04d}" + ('' if p['frames'] else '-' + row['cue'])
        if row['cue']:
            row['text'] = page.evaluate(CALLOUTS)
            row['overlap'] = overlaps(row['text'])
        row['file'] = name + '.jpg'
        page.screenshot(path=out / row['file'], type='jpeg', quality=94)
        frames.append(row)
    events = page.evaluate('motionEvents()')
    if not frames:
        raise ValueError('No frames captured for ' + p['name'])
    (out / (p['name'] + '.json')).write_text(json.dumps(dict(profile=p, frames=frames, events=events),
        ensure_ascii=False),encoding='utf8')
    print(p['name'], len(frames), frames[-1]['tick'], sum(bool(r.get('overlap')) for r in frames),flush=True)

def source_setup():
    setup=harness.PROBE.replace('a.save.deckScrolls = guard ?', 'a.save.deckScrolls = p.scroll ? [p.scroll] : guard ?')
    # Reuse the enemy intent/turn path with a playable visitor in the centre
    # of the enemy front rank. The visitor always uses the unawakened art.
    setup=setup.replace('!!fixture || deployed(id)', '!!fixture || (!p.invader && deployed(id))')
    # A previous cast can level an ally that becomes the next victim.
    # Each trial must start with exactly the same untouched roster.
    setup=setup.replace('window.prepare = p => {', '''const initial=structuredClone(a.save.roster);
        window.prepare = p => { a.save.roster=structuredClone(initial);''')
    setup=setup.replace('a.startBattle(stage,2719);',"""if(p.scroll && !a.save.unlockedScrolls.includes(p.scroll)) a.save.unlockedScrolls.push(p.scroll);
        a.startBattle(stage,2719);""")
    setup=setup.replace('a.battleAutoPlay = false;',"""a.battleAutoPlay = false;
        a.arrival.finish();
        if (p.phase===2) {
          for(const u of a.battleState.units) if(u.isBoss) u.bossPhase=u.bossMaxPhases=2;
        }
        if (p.scroll) {
          if(p.wounded) {
            for(const u of a.battleState.units)if(u.team==='player')u.hp=Math.ceil(u.maxHp*(.36+.07*u.slot));
            a.syncBattleHud();
          }
          playCard(p.scroll,true); return;
        }""")
    # Keep the same six receivers alive through the strongest multi-hit attacks.
    setup=setup.replace('hpMult:4,atkMult:.8','hpMult:24,atkMult:.8')
    return setup

def main():
    opt = argparse.ArgumentParser(description=__doc__)
    opt.add_argument('--root', type=Path, default=harness.ROOT)
    opt.add_argument('--size',default='1280x720')
    opt.add_argument('--out',type=Path,required=True)
    opt.add_argument('--actors',default='sun_wukong,nezha,nuwa,pangu,yang_jian,tongtian,hou_yi,boss_luohou')
    opt.add_argument('--kinds',default='ultimate')
    opt.add_argument('--forms',default='1')
    opt.add_argument('--invaders',action='store_true',help='Rehearse playable deities on the opposing side')
    opt.add_argument('--relics',default='')
    opt.add_argument('--scrolls',default='')
    opt.add_argument('--guards',action='store_true')
    opt.add_argument('--wounded',action='store_true')
    opt.add_argument('--frames',action='store_true')
    opt.add_argument('--reduced',action='store_true')
    opt.add_argument('--phase',type=int,choices=[1,2],default=1)
    opt.add_argument('--speed',type=int,choices=[1,2,3],default=1)
    opt.add_argument('--cues',default='cut,rise,ready,rush1,swing1,hits,after1,final,wave,recover,summon,flight,contact,scroll')
    args=opt.parse_args()
    harness.ROOT=args.root.resolve()
    w,h=map(int,args.size.split('x'))
    out=args.out/args.size
    out.mkdir(exist_ok=True,parents=True)
    errors=[]
    with harness.source_browser() as (browser,url):
        page=harness.open_game(browser,url,w,h,errors)
        routes=page.evaluate(source_setup())
        common=dict(skip=False,speed=args.speed,phase=args.phase,wounded=args.wounded,reduced=args.reduced,realm=4,frames=args.frames,
                    scene='primordial_chaos',cues=args.cues.split(','))
        profiles=[]
        actors=args.actors.split(',')
        for route in routes:
            id,kind=route['id'],route['kind']
            if 'all' not in actors and id not in actors or kind not in args.kinds.split(','):
                continue
            player=not id.startswith(('boss_','enemy_'))
            if args.invaders:
                if not player or kind=='exclusive': continue
                player=False
                route=dict(**route,invader=True)
            for form in (args.forms.split(',') if player else ['0']):
                mark='opponent-' if args.invaders else ''
                profiles.append(dict(**route,**common,name=f'{mark}{id}-{kind}-{form}',awakened=form=='1',progression=player))
        for key,source,module,constant in [('relic',args.relics,'treasures','ALL_TREASURE_IDS'),
                                          ('scroll',args.scrolls,'scrolls','ALL_SCROLL_IDS')]:
            if not source: continue
            ids=page.evaluate(f"async()=> (await import('/src/data/{module}.ts')).{constant}")
            for item in (ids if source=='all' else source.split(',')):
                if item not in ids: raise ValueError(item)
                profiles.append(dict(**common,**{key:item},name=f'{key}-{item}',id='nezha',kind='basic',refine=5))
        if args.guards:
            for item in harness.CASES:
                if item.startswith('guard_'):
                    profiles.append(dict(**common,guard=True,fixture=item,name=f'flip-{item}',id='sun_wukong',kind='basic'))
        if not profiles: raise ValueError('No matching cast')
        for p in profiles:
            cached=out/(p['name']+'.json')
            if cached.exists():
                previous=json.loads(cached.read_text(encoding='utf8'))
                if previous['profile']!=p:
                    raise ValueError('Use a fresh directory for changed capture settings: '+str(cached))
                if all((out/f['file']).is_file() for f in previous['frames']): continue
            play(page,out,p)
            if errors: raise RuntimeError(errors)
        print('Reviewed routes',len(profiles),args.size,flush=True)

if __name__=='__main__':
    main()
