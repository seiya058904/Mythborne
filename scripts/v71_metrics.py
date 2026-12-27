"""Recompute paired timings. Use raw unrounded samples for comparisons."""
import argparse
import json
import math
from collections import defaultdict
from pathlib import Path
from statistics import median, mean


def stats(xs):
    s=sorted(xs)
    return dict(p50=median(s),p95=s[math.ceil(.95*len(s))-1],p99=s[math.ceil(.99*len(s))-1],
                max=max(s),n=len(s),over16=sum(t>16.7 for t in s),over33=sum(t>33.4 for t in s),
                over50=sum(t>50 for t in s),excess=sum(max(0,t-16.7) for t in s))


def measure(d):
    if d['errors'] or d['glError'] or d['perf']['qualityTier']!='high':
        raise ValueError('Invalid trial')
    r=d['ready']
    common=dict(open=r,texture=d['perf']['textureMiB'],peak=d['perf']['peakTextureMiB'],
                bodies=sum(v[3] for v in d['assets'])/2**20)
    if 'fight' not in d:
        result=dict(**common,**{k:v[2] for k,v in d['views'].items()})
        if 'battle' in d:result['assets']=d['battle']
        if 'chunks' in d:result['chunks']=d['chunks']
        if 'launch' in d:result.update(launch=d['entry']-d['launch'],entry=d['entry'])
        if d['mode']=='visit':
            # Only this arm leaves the title alone for 2400 ms.
            result.update(stats([dt for t,dt in d['frames'] if r<=t<r+2200]))
            result['postTasks']=sum(r<=t<r+2200 for t,_ in d['tasks'])
            result['postTaskMs']=sum(dt for t,dt in d['tasks'] if r<=t<r+2200)
        return result
    f=d['fight']
    assert not f['glError'] and f['end']>f['enter']
    frames=[row for row in f['frames'] if f['enter']<=row[0]<f['end']]
    dt=[row[1] for row in frames]
    result=dict(**common,**stats(dt),ms=f['end']-f['enter'],entry=f['enter']-f['start'],
                js95=stats([row[2] for row in frames])['p95'],
                js99=stats([row[2] for row in frames])['p99'],
                heap=max(r[1] for r in f['heaps'])/2**20,
                uploads=len(f['uploads']),worstUpload=max(row[2] for row in f['uploads']),
                rate33=1000*sum(v>33.4 for v in dt)/(f['end']-f['enter']))
    strong=[r[1] for r in frames if r[5]]
    if strong:
        result['strong99']=stats(strong)['p99']
        result['strong33']=stats(strong)['over33']
    if f['profile']:
        result.update(draws=mean(r[3] for r in frames),calls=mean(r[4] for r in frames),
                      buffer=f['calls']['bufferSubData']/len(f['frames']))
        if f['gpu']:
            result.update(gpu50=median(f['gpu']),gpu95=stats(f['gpu'])['p95'])
    phases=f['phases']
    gaps=[b['t']-a['contact'] for a,b in zip(phases,phases[1:]) if 'contact' in a and a['kind']=='ultimate']
    if gaps:result['contactToNext']=median(gaps)
    return result


def collect(folders,replacement=None):
    files={}
    groups=defaultdict(lambda:defaultdict(list))
    # A repeat can replace specified filenames after unrelated work
    # overlaps a run. Keep both originals on disk, never pool them.
    overrides={p.name:p for p in replacement.glob('*.json')} if replacement else {}
    if replacement and not overrides:raise ValueError(f'Empty repeat folder {replacement}')
    for folder in folders:
        if not folder.is_dir():raise ValueError(f'No inputs at {folder}')
        for original in sorted(folder.glob('*.json')):
            path=overrides.pop(original.name,original)
            d=json.loads(path.read_text(encoding='utf8'))
            f=d.get('fight',{})
            metrics=measure(d)
            files[str(path)]=dict(build=d['build'],metrics=metrics,
                                  version=d['version'],gpu=d['gpu'],result=f.get('result'))
            key=f"{d['width']}-{d['mode']}-{d['cpu']}"
            groups[key][d['id']].append(metrics)
    if overrides:raise ValueError(f'No original for {sorted(overrides)}')
    if not files:raise ValueError('No trial files')
    rows={}
    for key, versions in groups.items():
        if len(versions)!=2 or len(set(map(len,versions.values())))>1:
            raise ValueError(f'Unpaired trials in {key}')
        ids=sorted(versions,key=lambda s:(s!='old',s))
        keys=set.intersection(*(set(m) for v in versions.values() for m in v))
        rows[key]={'ids':ids,'n':len(versions[ids[0]]),
                   'medians':{k:[round(median(m[k] for m in versions[v]),3) for v in ids] for k in sorted(keys)}}
    return dict(trials=files,groups=rows)


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('folders',type=Path,nargs='+')
    cli.add_argument('--output',type=Path)
    cli.add_argument('--replace',type=Path,help='Use these repeated trials in place of identically named inputs')
    args=cli.parse_args()
    data=collect(args.folders,args.replace)
    if args.output:
        with args.output.open('x',encoding='utf8') as fp:json.dump(data,fp,ensure_ascii=False,indent=1)
    for key,group in data['groups'].items():
        print(key,group['ids'],group['n'],group['medians'])
