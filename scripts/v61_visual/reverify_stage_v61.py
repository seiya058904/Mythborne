#!/usr/bin/env python3
"""Quick V6.1 deterministic stage re-capture for VIS-012 (boss_aobing P2) and VIS-014 (exclusive cut-in subtitles).
Handles V6.1 async lazy-loaded battleArrival gracefully without modifying scripts/qa_v6_stage.py.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))

import v3_choreography as harness
import qa_v6_stage as stage

AFTER_BASE = ROOT / 'output' / 'v61' / 'visual' / 'v61_after' / 'battle'


def patched_setup():
    setup = stage.source_setup()
    # New lineups can stream their own paintings even after the first cast.
    # Do not prepare the next actor against a still-mounted previous battle.
    setup = setup.replace('const a = window.__MYTHBORNE__, k = a.choreo, gl = a.gl;', 'const a = window.__MYTHBORNE__, gl = a.gl; let k = a.choreo;')
    setup = setup.replace('window.prepare = p => {', 'window.prepare = async p => {')
    setup = setup.replace(
        'a.startBattle(stage,2719);',
        """const priorBattle=a.battleState, deadline=performance.now()+30000;
        a.startBattle(stage,2719);
        while(!a.battleState || a.battleState===priorBattle || !a.arrival || !a.choreo) {
          if(performance.now()>deadline) fail('battle setup timed out');
          await new Promise(r=>setTimeout(r,20));
        }
        k = a.choreo;""",
    )
    setup = setup.replace('a.arrival.finish();', 'a.arrival?.finish?.();')
    return setup


def run_batch(browser, url: str, size: str, out_dir: Path, profiles: list[dict]):
    w, h = map(int, size.split('x'))
    target = out_dir / size
    target.mkdir(parents=True, exist_ok=True)
    errors = []
    page = harness.open_game(browser, url, w, h, errors)
    try:
        routes = page.evaluate(patched_setup())
        by_key = {(r['id'], r['kind']): r for r in routes}
        for spec in profiles:
            route = by_key[(spec['id'], spec['kind'])]
            p = dict(
                **route,
                skip=False, speed=1, phase=spec.get('phase', 1), wounded=False, reduced=False,
                realm=4, frames=False, scene='primordial_chaos',
                cues=spec['cues'],
                name=spec['name'],
                awakened=spec.get('awakened', False),
                progression=not spec['id'].startswith(('boss_', 'enemy_')),
            )
            stage.play(page, target, p)
            if errors:
                raise RuntimeError(errors)
    finally:
        page.close()


def main():
    with harness.source_browser() as (browser, url):
        run_batch(browser, url, '1280x720', AFTER_BASE / 'cast_boss_p2', [
            {'id': 'boss_aobing', 'kind': 'ultimate', 'phase': 2, 'cues': ['wave'], 'name': 'boss_aobing-ultimate-0'},
        ])
        run_batch(browser, url, '390x844', AFTER_BASE / 'cast_portrait', [
            {'id': 'boss_aobing', 'kind': 'ultimate', 'phase': 2, 'cues': ['wave'], 'name': 'boss_aobing-ultimate-0'},
        ])
        run_batch(browser, url, '390x844', AFTER_BASE / 'cast_ex_390', [
            {'id': 'ao_bing', 'kind': 'exclusive', 'awakened': True, 'cues': ['cut'], 'name': 'ao_bing-exclusive-1'},
            {'id': 'guanyin', 'kind': 'exclusive', 'awakened': True, 'cues': ['cut'], 'name': 'guanyin-exclusive-1'},
            {'id': 'shen_gongbao', 'kind': 'exclusive', 'awakened': True, 'cues': ['cut'], 'name': 'shen_gongbao-exclusive-1'},
        ])
    print('V6.1 stage re-verification complete!', flush=True)


if __name__ == '__main__':
    main()
