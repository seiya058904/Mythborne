#!/usr/bin/env python3
"""Rotate live WebGL battle frames, including the app's pause and settings panels."""
from __future__ import annotations

import argparse
import json

from v3_choreography import PROBE, ROOT, open_game, source_browser

SIZES = [(844, 390), (390, 844), (1280, 720), (320, 568), (568, 320), (844, 390)]
CASES = [
    ('tail', 'contact', 'orders'),
    ('pangu-exclusive', 'attack', 'settings'),
    ('sun_wukong-ultimate', 'banner-ultimate', ''),
    ('nuwa-ultimate', 'group', ''),
    ('yuanshi-exclusive', 'group', ''),
    ('ward_cap', 'impact-6', 'orders'),
    ('guard_tishen', 'banner-guardian', ''),
]

CHECK = r"""() => {
  const a=window.__MYTHBORNE__, k=a.choreo, gl=a.gl;
  const props=[], draw=gl.drawProps;
  gl.drawProps=function(items) {props.push(...items);draw.call(this,items)};
  if(a.modal!=='none') a.updateState(.1);
  a.renderWebGL();
  gl.drawProps=draw;
  const f=a.fx.actionFrame, action=f?.action, v=a.battleVisuals.get(k.focusTargetUid);
  const missed=[];
  if (f && (f.width!==gl.width || f.height!==gl.height)) missed.push('frame size');
  if (k.hitstopTimer>0 && action?.technique.delivery==='avatar') {
    const w=props.findLast(p=>!p.additive&&p.propId==='prop_jingu_bang');
    if (!w || Math.hypot(w.x+w.w*47/96*Math.cos(w.rot)-v.x,
          w.y+w.w*47/96*Math.sin(w.rot)-v.y)>.01) missed.push('staff tip');
  }
  for (const [uid,u] of a.battleVisuals) {
    if (uid!==k.actingUid && !u.offsetX && !u.offsetY && Math.hypot(u.x-u.baseX,u.y-u.baseY)>1) missed.push('slot '+uid);
  }
  const notes=[];
  for (const n of a.presentation.numbers) {
    const b=n.element.getBoundingClientRect();
    if (+n.element.style.opacity>.1 && (b.left<-.5||b.right>gl.width+.5||b.top<-.5||b.bottom>gl.height+.5)) {
      missed.push('text '+n.element.textContent+' '+JSON.stringify(b));
    }
    notes.push([n.element.textContent,n.age]);
  }
  const error=gl.gl.getError();
  if (error) missed.push('WebGL '+error);
  return {
    missed, modal:a.modal, size:gl.width+'x'+gl.height,
    centers:[...a.battleVisuals.values()].map(u=>[+u.x.toFixed(3),+u.y.toFixed(3)]),
    state:{time:action?.time,queued:k.queue.length,banner:k.activeBanner?.timer,stop:k.hitstopTimer,
           index:action?.index,notes,battleTime:a.battleTime},
  };
}"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--chrome', help='local Chrome executable')
    parser.add_argument('--capture', action='store_true', help='save one image per pose and viewport')
    args = parser.parse_args()
    out = ROOT / 'output' / 'v3' / 'choreo' / 'rotation'
    out.mkdir(parents=True, exist_ok=True)
    errors, cases = [], {}
    with source_browser(args.chrome) as (browser, url):
        version = browser.version
        page = open_game(browser, url, *SIZES[0], errors)
        page.evaluate(PROBE)
        for case, shot, modal in CASES:
            route = dict(zip(('id', 'kind'), case.split('-'))) if '-' in case else dict(fixture=case)
            profile = dict(name=case, speed=1, skip=False, reduced=False, capture=True, **route)
            page.evaluate('window.prepare', profile)
            while True:
                row = page.evaluate('window.advanceProbe()')
                if 'shot' not in row:
                    raise AssertionError(f'{case} did not reach {shot}')
                if row['shot'] == shot:
                    break
            reference = page.evaluate(CHECK)
            if modal:
                selector = '#btn-war-room' if modal == 'orders' else '.skirmish [data-open-modal="settings"]'
                page.locator(selector).click(timeout=3000)
            records = []
            for i, (w, h) in enumerate(SIZES):
                page.set_viewport_size(dict(width=w, height=h))
                page.wait_for_function('() => {const b=window.__MYTHBORNE__.board;return b.width===innerWidth && b.height===innerHeight}')
                check = page.evaluate(CHECK)
                if check['state'] != reference['state'] or check['modal'] != (modal or 'none'):
                    errors.append(f'{case}: clock or modal changed at {w}x{h}')
                errors.extend(f'{case} {w}x{h}: {e}' for e in check['missed'])
                if args.capture:
                    page.screenshot(path=str(out / f'{case}-{i}-{w}x{h}.png'))
                records.append(check)
            if records[-1]['centers'] != reference['centers']:
                errors.append(f'{case}: units moved on a viewport round trip')
            if modal:
                page.locator('[data-close-modal]').first.click(timeout=3000)
                resumed = page.evaluate(CHECK)
                if resumed['state'] != reference['state'] or resumed['modal'] != 'none':
                    errors.append(f'{case}: incorrect resume')
                if args.capture:
                    page.screenshot(path=str(out / f'{case}-resume.png'))
            if case == 'tail':
                while 'shot' in row:
                    row = page.evaluate('window.advanceProbe()')
            cases[case] = records
            print(case, len(records), 'views', len(errors), 'errors so far', flush=True)
    report = dict(method='Controlled captured poses, actual Chrome viewport changes', chrome=version,
                  errors=errors, records=cases)
    (out / 'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    if errors:
        raise SystemExit('\n'.join(errors))


if __name__ == '__main__':
    main()
