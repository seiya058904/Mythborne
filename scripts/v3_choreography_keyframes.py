#!/usr/bin/env python3
"""Capture combat poses, formation callouts and relic arrivals from the actual WebGL app.

The game clock advances at controlled 1/60 s intervals. Only named frames are
submitted to WebGL. These stills cannot measure display performance or replace
live gameplay footage. Realm overrides leave the actor's combat stats unchanged.
"""
from __future__ import annotations

import argparse
import json
import re
from itertools import combinations

from v3_choreography import PROBE, ROOT, open_game, source_browser


SCENES = ['east_sea', 'flame_mountain', 'heaven_gate', 'sword_array', 'primordial_chaos']
NEXT = r"""p => {
  const app=window.__MYTHBORNE__, k=app.choreo, fx=app.fx;
  const seen=window.shots;
  const relic=p.relic, tail=p.fixture==='tail';
  while ((k.isBusy() || relic && fx.treasureManifests.length) && seen.frame<1200) {
    seen.frame++;
    app.time+=1/60;
    app.updateState(1/60);
    const events=window.motionEvents(), last=events.at(-1);
    const f=fx.actionFrame, m=f?.action;
    let label;
    if (relic) {
      const r=fx.treasureManifests[0];
      if (!r) continue;
      const t=r.t/r.contact, count=r.targets.size-r.pending.size;
      if (count) label='contact'+count;
      else label=t>.91?'flight':t>.51?'charge':t>.28?'manifest':null;
    } else {
      if (m && m.cast.deityId===p.id && m.cast.skillKind===p.kind) seen.active=true;
      if (!seen.active) continue;
      if (tail && last?.type==='death' && !seen.death) seen.death=seen.frame;
      if (m && m.cast.deityId!==p.id && !seen.death) break;
      if (seen.death) {
        const age=seen.frame-seen.death;
        label=[0,6,15,27,43,62,80,94].includes(age)?'fall'+age:null;
      }
      if (!label && m && m.cast.deityId===p.id) {
        const n=m.index+1, t=m.time-m.contactAt, banner=k.activeBanner;
        if (!m.index && banner?.casterUid) {
          const age=1-banner.timer/banner.maxTimer;
          label=age>=.91?'depart':age>=.77?'turn':age>=.46?'banner':
            age>=.31?'flare':age>=.18?'brandish':age>=.09?'intro':null;
        }
        else if (m.phase==='approach' && f.windup>.9 && f.launch===0) label='gather';
        else if (m.phase==='approach') label=f.launch>.925?'swing'+n:f.launch>.72?'rush'+n:f.launch>.45?'wind'+n:null;
        else if (m.groupSupport && m.phase==='recovery' && !m.supportEvents.has(k.queue[0])) label='group';
        else if (m.last && t>=.27 && p.beats.includes('last')) label='last';
        else if(t>=.42) label='fade';
        else if(t>=.27) label='echo'+n;
        else if(t>=.1) label='after'+n;
        else if(t===0) label='impact'+n;
      }
    }
    if (!label || seen.labels.has(label) || !p.beats.includes(label) && !p.beats.includes('all')) continue;
    seen.labels.add(label);
    app.renderWebGL();
    return {frame:seen.frame,label,kind:last?.type,grade:m?.grade??fx.treasureManifests[0]?.refine,
      stars:m?.stars,awakened:m?.awakened,banner:k.activeBanner?1-k.activeBanner.timer/k.activeBanner.maxTimer:null,
      events:events.length,launch:f?.launch,glerror:app.gl.gl.getError()};
  }
  return null;
}"""

CALLOUTS = r"""() => {
  const numbers=Array.from(window.__MYTHBORNE__.fxTextLayer.querySelectorAll('.float-text'));
  return numbers.map(n=>{
    const r=n.getBoundingClientRect(), b=n.querySelector('b')?.getBoundingClientRect();
    const extra=n.querySelector('small')?.getBoundingClientRect();
    const label=n.querySelector('span')?.getBoundingClientRect();
    const v=n.dataset.target && document.querySelector('.battle-unit-ov[data-uid="'+CSS.escape(n.dataset.target)+'"]');
    const bar=v && v.querySelector('.bu-hp-track')?.getBoundingClientRect();
    return {target:n.dataset.target, text:n.textContent, main:n.querySelector('b')?.textContent,
      paired:n.querySelector('small')?.textContent, opacity:Number(getComputedStyle(n).opacity),
      rect:[r.left,r.top,r.right,r.bottom], digits:b&&[b.left,b.top,b.right,b.bottom],
      label:n.querySelector('span')?.textContent, title:label&&[label.left,label.top,label.right,label.bottom],
      extra:extra&&[extra.left,extra.top,extra.right,extra.bottom],
      hp:bar && [bar.left,bar.top,bar.right,bar.bottom]};
  });
}"""


def overlaps(notes):
    """Measure amounts, combo totals and shared captions, ignoring shadows and fades."""
    boxes, tracks = [], {}
    for n in notes:
        if n.get('hp'):
            tracks[n['target']] = n['hp']
        if n['opacity'] < .2:
            continue
        if n.get('main') and (re.search('[+-]?[0-9]', n['main']) or ' 人 ' in n['main']):
            boxes.append((n['main'], n['digits']))
        if n.get('extra'):
            boxes.append((n['paired'], n['extra']))
        if n.get('title') and '击' in n.get('label', '') and re.search('[0-9]', n['label']):
            boxes.append((n['label'], n['title']))
    result = []
    for (a, r), (b, s) in combinations(boxes + [('hp:' + uid, bar) for uid, bar in tracks.items()], 2):
        if a.startswith('hp:'):
            continue
        dx = min(r[2], s[2]) - max(r[0], s[0])
        dy = min(r[3], s[3]) - max(r[1], s[1])
        if dx > 2 and dy > 2:
            result.append([a, b, round(dx, 2), round(dy, 2)])
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--size', default='1280x720')
    parser.add_argument('--scene', choices=SCENES, default=SCENES[0])
    parser.add_argument('--casts', default='tail,yuanshi-exclusive,nuwa-ultimate',
                        help='comma-separated deity-action names, or tail for a last-hit fixture')
    parser.add_argument('--realms', default='0,4', help='realm indices, 0..4')
    parser.add_argument('--progression', action='store_true', help='start with matching levels and stars from the roster')
    parser.add_argument('--awakened', action='store_true', help='start in the alternate form, requires --progression')
    parser.add_argument('--relics', default='', help='comma-separated relic ids, e.g. dinghai_pearls,chaos_bell')
    parser.add_argument('--refines', default='1,5')
    parser.add_argument('--revive', action='store_true', help='start revival skills with one fallen ally')
    parser.add_argument('--beats', default='gather,rush1,impact1,impact3,group,fall15,charge,contact1,contact5',
                        help='comma-separated samples, e.g. intro,brandish,flare,banner,turn,depart for six cut-in phases')
    parser.add_argument('--css-ms', type=int, default=0,
                        help='optional real-time delay for CSS transitions while simulation is stopped')
    parser.add_argument('--check-overlap', action='store_true',
                        help='fail on >2px intersections between amount/caption text boxes and associated HP bars')
    parser.add_argument('--tag', default='stills')
    options = parser.parse_args()
    if options.awakened and not options.progression:
        parser.error('--awakened requires --progression')
    if not re.fullmatch('[a-zA-Z0-9_-]+', options.tag):
        parser.error('use a plain folder name for --tag')
    width, height = map(int, options.size.split('x'))
    out = ROOT / 'output/v3/choreo' / options.tag / f'{width}x{height}-{options.scene}'
    out.mkdir(parents=True, exist_ok=True)
    errors, result = [], {}
    profiles = []
    for route in filter(None, options.casts.split(',')):
        actor, kind = ('sun_wukong', 'ultimate') if route == 'tail' else route.rsplit('-', 1)
        for grade in map(int, options.realms.split(',')):
            if not 0 <= grade <= 4:
                parser.error('realm must be between 0 and 4')
            revive = options.revive and (kind == 'exclusive' and actor in ('guanyin', 'nuwa') or
                                         kind == 'ultimate' and actor == 'nuwa' and options.awakened)
            if revive and options.awakened and kind == 'exclusive' and actor == 'nuwa':
                revive = 3
            profiles.append(dict(id=actor, kind=kind, fixture='tail' if route == 'tail' else None,
                                 realm=grade, revive=revive, progression=options.progression,
                                 awakened=options.awakened, name=f'{route}-{grade}'))
    for relic in filter(None, options.relics.split(',')):
        for refine in map(int, options.refines.split(',')):
            if not 1 <= refine <= 5:
                parser.error('refine must be between 1 and 5')
            profiles.append(dict(id='nezha', kind='basic', relic=relic, refine=refine,
                                 name=f'{relic}-{refine}'))
    with source_browser() as (browser, url):
        page = open_game(browser, url, width, height, errors)
        routes = {(r['id'], r['kind']) for r in page.evaluate(PROBE)}
        relics = page.evaluate("async()=> (await import('/src/data/treasures.ts')).ALL_TREASURE_IDS")
        for p in profiles:
            if (p['id'], p['kind']) not in routes or ('relic' in p and p['relic'] not in relics):
                parser.error('unknown profile ' + p['name'])
            p.update(scene=options.scene,speed=1,reduced=False,skip=False,capture=True,beats=options.beats.split(','))
            page.evaluate("window.shots={frame:0,labels:new Set()}; void 0")
            page.evaluate("window.prepare", p)
            frames = result[p['name']] = []
            while (row := page.evaluate(NEXT, p)):
                if options.css_ms:
                    page.wait_for_timeout(options.css_ms)
                row['callouts'] = page.evaluate(CALLOUTS)
                row['overlaps'] = overlaps(row['callouts'])
                file = f"{p['name']}-{row['label']}.png"
                page.screenshot(path=str(out/file))
                frames.append(dict(file=file,**row))
                if row['glerror']:
                    errors.append(f"{file} WebGL {row['glerror']}")
                if row['overlaps'] and options.check_overlap:
                    errors.append(f"{file} overlap {row['overlaps']}")
            if not frames:
                errors.append(f"{p['name']}: no requested poses")
            print(p['name'], ' '.join(row['label'] for row in frames), flush=True)
        chrome = browser.version
        page.close()
    report = dict(options=vars(options), chrome=chrome, records=result, errors=errors)
    (out/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    if errors:
        raise RuntimeError(errors)


if __name__ == '__main__':
    main()
