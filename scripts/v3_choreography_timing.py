#!/usr/bin/env python3
"""Verify HP, damage labels and the result gate in a running Chromium game.

The app owns its real animation loop. A second requestAnimationFrame observes
computed DOM styles. These seeded, instrumented turns measure ordering and
durations only. The style reads add overhead and cannot measure display FPS.
"""
from __future__ import annotations

import argparse
import json

from v3_choreography import ROOT, open_game, source_browser

# Hero, skill, number of victims, controlled starting HP (zero keeps full HP).
CASES = [
    ('yunxiao', 'ultimate', 6, 0),
    ('yunxiao', 'ultimate', 6, 111),
    ('nezha', 'basic', 1, 80),
    ('sun_wukong', 'ultimate', 1, 615),
]

PLAY = r"""async profile => {
  const {id,kind,speed,count,hp} = profile;
  const a = window.__MYTHBORNE__;
  Object.assign(a.settings,{autoPlayCards:false,battleSpeed:speed,reducedMotion:false,skipUltCutscene:false});
  a.save.roster[id] = {id,level:14,xp:0,stars:2,shards:0,realm:1,skillLv:2};
  a.save.formation = [null,id,null,null,null,null];
  a.save.equippedTreasures = [null,null,null];
  a.save.deckScrolls = [];
  const {CAMPAIGN_STAGES} = await import('/src/data/campaign.ts');
  const stage = {...CAMPAIGN_STAGES[0], enemies:Array.from({length:count},(_,i)=>({
    deityId:'enemy_yaksha',slot:[4,3,5,1,0,2][i],level:17,hpMult:4,atkMult:.8,
  }))};
  a.startBattle(stage,2719);
  a.battleAutoPlay = false;
  const actor = a.battleState.units.find(u=>u.team==='player');
  Object.assign(actor,{spd:600,rage:kind==='ultimate'?100:0,plannedAction:kind,crit:0});
  const foes = a.battleState.units.filter(u=>u.team==='enemy');
  if (hp) for (const u of foes) u.hp=hp;
  a.syncBattleHud();

  // Let the setup transition settle before we start the real action.
  const nextFrame = () => new Promise(resolve=>requestAnimationFrame(resolve));
  await nextFrame();
  const bars = [...document.querySelectorAll('.bu-echo')];
  await Promise.allSettled(bars.flatMap(el=>el.getAnimations().map(anim=>anim.finished)));
  const frames=[], events=[], start=performance.now(), now=()=>+(performance.now()-start).toFixed(2);
  const make = a.makeChoreoCallbacks.bind(a);
  a.makeChoreoCallbacks = () => {
    const cb = make(), old = cb.onEventDispatched;
    cb.onEventDispatched = e => {
      events.push({at:now(),type:e.type,target:e.targetUid || e.casterUid,hp:e.hpAfter,amount:e.amount});
      old(e);
    };
    return cb;
  };
  a.handleExecuteArena();
  const scale = el => {
    const transform = getComputedStyle(el).transform;
    return transform==='none' ? null : new DOMMatrixReadOnly(transform).a;
  };
  while (now()<10000) {
    await nextFrame();
    const at = now(), samples = {};
    const notes = [...a.fxTextLayer.querySelectorAll('.float-text')];
    for (const u of foes) {
      const el = a.battleUnitDomMap.get(u.uid);
      const note = notes.find(e=>e.dataset.target===u.uid && e.querySelector('b')?.textContent.startsWith('-'));
      samples[u.uid] = {
        hp:a.getDisplayUnit(u).hp, text:note?.textContent || '', opacity:note?+getComputedStyle(note).opacity:0,
        echo:el && scale(el.querySelector('.bu-echo')), bar:el && scale(el.querySelector('.bu-hp-fill')),
        hidden:!el || el.style.display==='none',
      };
    }
    frames.push({at,samples});
    if (a.battleResult) break;
    if (!hp && at>5700 && events.some(e=>e.type==='cast' && e.target!==actor.uid)) break;
  }
  return {frames,events,profile,ended:!!a.battleResult};
}"""


def summarize(data):
    events = data['events']
    last = {ev['target']: ev for ev in events if ev['type'] == 'damage' and ev['target'].startswith('e_')}
    end = next((ev['at'] for ev in events if ev['type'] == 'battle_end'), None)
    out = []
    for uid, hit in last.items():
        samples = [(round(f['at'] - hit['at'], 2), f['samples'][uid])
                   for f in data['frames'] if f['at'] >= hit['at']]

        def first(condition):
            return next((t for t, s in samples if condition(s)), None)

        out.append(dict(
            uid=uid, hitAt=hit['at'], hp=hit['hp'],
            hpLag=first(lambda s: s['hp'] == hit['hp']),
            textLag=first(lambda s: s['opacity'] > .5 and str(hit['amount']) in s['text']),
            lastText=max((t for t, s in samples if s['opacity'] > .02), default=None),
            disappearAt=first(lambda s: s['hidden']),
            # A tolerance of 0.05% of the full bar is well below one CSS pixel.
            echoDone=first(lambda s: not s['hidden'] and s.get('echo') is not None and s.get('bar') is not None and
                           s['hp'] == hit['hp'] and abs(s['echo'] - s['bar']) <= .0005),
            combatEnd=round(end - hit['at'], 2) if end is not None else None,
        ))
    return out


def validate(profile, ended, rows):
    if profile['count'] != len(rows) or bool(profile['hp']) != ended:
        return 'unexpected targets or result'
    for row in rows:
        if row['hpLag'] is None or row['textLag'] is None or row['lastText'] is None:
            return 'missing HP update or damage label'
        if row['echoDone'] is None or row['lastText'] < row['echoDone']:
            return 'damage label expired before HP echo'
        if ended and (row['disappearAt'] is None or row['combatEnd'] is None or row['lastText'] < row['disappearAt']):
            return 'victim still visible after damage label'
        if ended:
            rate = 2.45 if profile['speed'] == 3 else profile['speed']
            readable = (1460 if profile['kind'] == 'basic' else 1950) / rate
            # Normal release is at 90% of the label lifetime. Reserve a
            # margin for independent frame observers and slow machines.
            if row['combatEnd'] < .83 * readable or row['lastText'] < .75 * readable:
                return 'result interrupted the last hit'
    return None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--size', default='1280x720', help='viewport in CSS pixels')
    parser.add_argument('--chrome', help='local Chrome executable')
    parser.add_argument('--frames', action='store_true', help='save raw per-frame samples for diagnosis')
    options = parser.parse_args()
    width, height = map(int, options.size.split('x'))
    out = ROOT / 'output' / 'v3' / 'choreo' / f'timing-{width}x{height}'
    out.mkdir(parents=True, exist_ok=True)
    errors, records = [], {}
    with source_browser(options.chrome) as (browser, url):
        version = browser.version
        for hero, kind, count, hp in CASES:
            for speed in (1, 2, 3):
                name = f'{hero}-{kind}-{speed}-{count}-{hp}'
                profile = dict(id=hero, kind=kind, speed=speed, count=count, hp=hp)
                page_errors = []
                page = open_game(browser, url, width, height, page_errors)
                data = page.evaluate(PLAY, profile)
                page.close()
                if options.frames:
                    (out / (name + '.json')).write_text(
                        json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
                rows = summarize(data)
                records[name] = rows
                reason = validate(profile, data['ended'], rows)
                if reason:
                    errors.append(f'{name}: {reason}')
                errors.extend(f'{name}: {error}' for error in page_errors)
                print(name, rows[-1] if rows else 'No contact', flush=True)
    summary = dict(
        method='Headless Chromium, real-time requestAnimationFrame, seeded setup, CSS scale observations',
        timeUnit='milliseconds', chrome=version, size=options.size, records=records, errors=errors,
    )
    (out / 'report.json').write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding='utf-8')
    print(out / 'report.json')
    if errors:
        raise SystemExit('\n'.join(errors))


if __name__ == '__main__':
    main()
