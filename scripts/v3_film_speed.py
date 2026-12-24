#!/usr/bin/env python3
"""Replay the same public mature fixture via the real launch button at five settings.

python -X utf8 scripts/v3_film_speed.py --web dist --cast casting-take-02 --name trio-check
"""
from __future__ import annotations

import argparse
import json
import re

from playwright.sync_api import sync_playwright
from v3_film import ROOT, OUTPUT, verify_web
from v3_film_present import run, write


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--web',default='dist')
    parser.add_argument('--cast',required=True)
    parser.add_argument('--name',required=True)
    options=parser.parse_args()
    if not all(re.fullmatch('[A-Za-z0-9_-]+',k) for k in (options.name,options.cast)):
        raise ValueError('Invalid sample or fixture name')
    cast=json.loads((OUTPUT/options.cast/'cast.json').read_text(encoding='utf-8'))
    web=(ROOT/options.web).resolve()
    digest=verify_web(web)
    out=OUTPUT/options.name
    out.mkdir(parents=True,exist_ok=False)
    write(out/'fixture.json',cast)
    samples={}
    modes=[('1x',1,False,False),('2x',2,False,False),('3x',3,False,False),
           ('skip',1,True,False),('reduced',1,False,True)]
    with sync_playwright() as pw:
        for key,speed,skip,reduced in modes:
            sample,_=run(pw,web,out/key,key,digest,cast['seed'],speed,skip,reduced,cast)
            samples[key]=sample
    if verify_web(web)!=digest:
        raise RuntimeError('Build changed during replay')
    first=samples['1x']
    changed=[key for key,sample in samples.items() if
             sample['result']['outcomeSha256']!=first['result']['outcomeSha256'] or
             any(sample[k]!=first[k] for k in ('startingPosition','browser','graphics'))]
    write(out/'summary.json',dict(changed=changed,samples=samples))
    if changed:
        raise RuntimeError(f'Outcomes or inputs changed in {changed}')
    print('All five settings matched',first['result']['outcomeSha256'],flush=True)


if __name__=='__main__':
    main()
