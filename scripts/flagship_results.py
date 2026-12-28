"""Validate raw flagship trials and export one row per fresh Chrome process.

python scripts/flagship_results.py --out docs/flagship/trials.csv DIR [DIR ...]
The .json or .json.gz inputs stay local. SHA-256 covers the file as stored.
Keep slow visits, report each visit separately and isolate GPU profiles.
"""
import argparse
import csv
import hashlib
from collections import defaultdict
from pathlib import Path
from statistics import median

import flagship_battle as battle
import flagship_loading as loading
from flagship_trials import decode_trial


def measurements(path):
    raw=path.read_bytes()
    d=decode_trial(path,raw)
    source=path.parent.name
    kind=d['mode']
    expected=f"{d['id']}-{d['width']}-{kind}-{d['cpu']}-{d['pair']}.json"
    if path.name not in (expected,expected+'.gz') or d['id'] not in ('old','new'):
        raise ValueError(f'Unexpected visit: {path}')
    fight=kind in ('chain','auto','profile')
    if not fight and kind not in ('idle','rush','browse','network'):
        raise ValueError(kind)
    row=(battle if fight else loading).summarize(d)
    if fight:
        start,end=battle.interval(d)
        row.update(jsMean=row['jsTime']/row['n'],over100=sum(
            dt>100 for t,dt,*_ in d['frames'] if start<=t<=end))
        periods=[(dt, d['frames'][i-1][2] if i else 0)
                 for i,(t,dt,*_) in enumerate(d['frames']) if start<=t<=end]
        row['over50WithSlowLoop']=sum(dt>50 and prev>16.7 for dt,prev in periods)
    if kind=='auto':
        # The interval ending on the first battle frame spans the transition.
        # Keep it in the main result and expose the shorter windows too.
        frames=[r for r in d['frames'] if start<=r[0]<=end]
        first=d['actions'][0]['t']
        row['cutInMs']=frames[0][1]
        row['beforeCastMs']=first-start
        for label,lo,hi in [('inBattle',start,end),('preCast',start,first),('afterCast',first,end)]:
            part=battle.stats([r[1] for r in frames if lo<r[0]<=hi])
            row.update({label+'_'+k:v for k,v in part.items() if k in ('n','p95','over33','over50','max','excess')})
        row['postSecond50']=sum(r[1]>50 for r in frames if r[0]>=start+1000)
    key=(source,kind,d['width'],d['cpu'])
    signature=(d['version'],battle.signature(d) if fight else d['gpu'])
    meta=dict(sample=source,mode=kind,width=d['width'],cpu=d['cpu'],pair=d['pair'],
              side=d['id'],order=1 if (d['id']=='old')==(d['pair']%2==0) else 2,
              build=d['build'],browser=d['version'],sha256=hashlib.sha256(raw).hexdigest())
    return key,signature,meta,row


def collect(folders):
    refs,builds={},{}
    groups=defaultdict(dict)
    for folder in folders:
        files=sorted([*folder.glob('*.json'),*folder.glob('*.json.gz')])
        if not files:
            raise ValueError(f'No raw visits in {folder}')
        for path in files:
            key,signature,meta,values=measurements(path)
            if signature!=refs.setdefault(key,signature):
                raise ValueError(f'Playback or environment mismatch: {path}')
            if meta['build']!=builds.setdefault((key[0],meta['side']),meta['build']):
                raise ValueError(f'Mixed builds: {path}')
            index=(meta['pair'],meta['side'])
            if index in groups[key]:
                raise ValueError(f'Duplicate visit: {path}')
            groups[key][index]=(meta,values)
    for key,data in sorted(groups.items()):
        n=len(data)//2
        if set(data)!={(i,s) for i in range(n) for s in ('old','new')}:
            raise ValueError(f'Incomplete pairs: {key}')
        common=set.intersection(*(set(row) for _,row in data.values()))
        print(*key,n,'pairs')
        for field in sorted(common):
            a,b=([data[i,side][1][field] for i in range(n)] for side in ('old','new'))
            print(f'  {field}: {median(a):.3f} -> {median(b):.3f} | lower {sum(y<x for x,y in zip(a,b))}/{n}')
        for meta,values in sorted(data.values(),key=lambda d:(d[0]['pair'],d[0]['order'])):
            yield {**meta,**{k:round(v,6) for k,v in values.items()}}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folders',type=Path,nargs='+')
    parser.add_argument('--out',type=Path)
    args=parser.parse_args()
    rows=list(collect(args.folders))
    if args.out:
        fields=dict.fromkeys(key for row in rows for key in row)
        args.out.parent.mkdir(parents=True,exist_ok=True)
        with args.out.open('w',encoding='utf-8',newline='') as output:
            writer=csv.DictWriter(output,fieldnames=list(fields),lineterminator='\n')
            writer.writeheader()
            writer.writerows(rows)


if __name__=='__main__':
    main()
