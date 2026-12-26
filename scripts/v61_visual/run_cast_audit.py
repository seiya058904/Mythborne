#!/usr/bin/env python3
"""Run deterministic 60Hz WebGL choreography audit across ALL 26 playable heroes (awakened ultimates)
and ALL 5 Bosses Phase 2 (on 1280x720) plus key showcase heroes & bosses on mobile portrait (390x844).
Wraps scripts/qa_v6_stage.py without modifying it, then audits every captured frame's callout rects,
viewport bounds, overlaps, and builds labeled PIL contact sheets.
"""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT_BASE = ROOT / 'output' / 'v61' / 'visual' / 'v60_baseline' / 'battle'

PLAYABLE_26 = [
    'sun_wukong', 'nezha', 'pangu', 'nuwa', 'yang_jian', 'tongtian', 'hou_yi', 'baize',
    'ao_bing', 'wen_zhong', 'hong_haier', 'yunxiao', 'laojun', 'yuanshi', 'fuxi', 'xingtian',
    'guanyin', 'tang_sanzang', 'niu_mowang', 'zhao_gongming', 'tieshan', 'leizhenzi',
    'jiang_ziya', 'shen_gongbao', 'zhu_bajie', 'sha_wujing',
]
BOSSES_5 = ['boss_luohou', 'boss_wenzhong', 'boss_lijing', 'boss_niumowang', 'boss_aobing']
PORTRAIT_SHOWCASE = [
    'sun_wukong', 'nezha', 'pangu', 'nuwa', 'yang_jian', 'tongtian', 'hou_yi', 'yunxiao', 'laojun', 'baize',
]


def run_stage(args: list[str], label: str):
    cmd = [sys.executable, str(ROOT / 'scripts' / 'qa_v6_stage.py'), *args]
    print(f'>>> [{label}] {" ".join(args)}', flush=True)
    proc = subprocess.run(cmd, cwd=ROOT, text=True)
    if proc.returncode != 0:
        raise RuntimeError(f'{label} failed with exit code {proc.returncode}')


def audit_dir(folder: Path, w: int, h: int) -> list[dict]:
    findings = []
    if not folder.is_dir():
        return findings
    for jf in sorted(folder.glob('*.json')):
        data = json.loads(jf.read_text(encoding='utf8'))
        name = data['profile']['name']
        for fr in data.get('frames', []):
            ov = fr.get('overlap') or []
            clipped = []
            for note in fr.get('text') or []:
                if note.get('opacity', 0) < 0.25:
                    continue
                r = note.get('rect')
                if not r:
                    continue
                if r[0] < -2 or r[1] < -2 or r[2] > w + 2 or r[3] > h + 2:
                    clipped.append({'text': note.get('text'), 'rect': [round(x, 1) for x in r]})
            title = fr.get('title') or {}
            title_issue = bool(title and (title.get('escaped') or (title.get('live') and not title.get('ready'))))
            if ov or clipped or title_issue or fr.get('gl'):
                findings.append({
                    'actor': name,
                    'size': f'{w}x{h}',
                    'tick': fr.get('tick'),
                    'cue': fr.get('cue'),
                    'file': str((folder / fr['file']).relative_to(ROOT)).replace('\\', '/'),
                    'overlaps': ov,
                    'clippedCallouts': clipped,
                    'title': title if title_issue else None,
                    'gl': fr.get('gl'),
                })
    return findings


def main():
    cues = 'cut,swing1,hit1,after1,wave'
    run_stage([
        '--size', '1280x720',
        '--out', str(OUT_BASE / 'cast_26'),
        '--actors', ','.join(PLAYABLE_26),
        '--kinds', 'ultimate',
        '--forms', '1',
        '--cues', cues,
    ], '26 Heroes Ultimate 1280x720')

    run_stage([
        '--size', '1280x720',
        '--out', str(OUT_BASE / 'cast_boss_p2'),
        '--actors', ','.join(BOSSES_5),
        '--kinds', 'ultimate',
        '--phase', '2',
        '--cues', cues,
    ], '5 Bosses Phase 2 Ultimate 1280x720')

    run_stage([
        '--size', '390x844',
        '--out', str(OUT_BASE / 'cast_portrait'),
        '--actors', ','.join(PORTRAIT_SHOWCASE),
        '--kinds', 'ultimate',
        '--forms', '1',
        '--cues', cues,
    ], '10 Showcase Heroes Ultimate 390x844')

    run_stage([
        '--size', '390x844',
        '--out', str(OUT_BASE / 'cast_portrait'),
        '--actors', ','.join(BOSSES_5),
        '--kinds', 'ultimate',
        '--phase', '2',
        '--cues', cues,
    ], '5 Bosses Phase 2 Ultimate 390x844')

    all_findings = []
    all_findings.extend(audit_dir(OUT_BASE / 'cast_26' / '1280x720', 1280, 720))
    all_findings.extend(audit_dir(OUT_BASE / 'cast_boss_p2' / '1280x720', 1280, 720))
    all_findings.extend(audit_dir(OUT_BASE / 'cast_portrait' / '390x844', 390, 844))

    out_json = ROOT / 'output' / 'v61' / 'visual' / 'battle_cast_audit.json'
    out_json.write_text(json.dumps(all_findings, ensure_ascii=False, indent=2), encoding='utf8')
    print(f'Cast audit complete: {len(all_findings)} automated anomalies -> {out_json}', flush=True)

    # Build PIL contact sheets
    subprocess.run([sys.executable, str(ROOT / 'scripts' / 'v61_visual' / 'build_sheets.py'), 'cast'], cwd=ROOT, check=True)


if __name__ == '__main__':
    main()
