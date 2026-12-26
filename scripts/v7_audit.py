"""Rebuild the offline refinement report from the locked battle and Chrome runs."""
from collections import defaultdict
from itertools import combinations
from statistics import mean
from pathlib import Path
from math import ceil
from random import Random
import json
from v7_sim.refine_fit import utility

root=Path('output/refine')
perf=Path('output/playwright/refine')
def load(p):
    return json.loads(p.read_text(encoding='utf8'))

def quant(v,p):
    return sorted(v)[ceil(len(v)*p)-1]

def accuracy(rows,key,endpoint='score',threshold=.05):
    correct=0
    count=0
    for a,b in combinations(rows,2):
        d=a[endpoint]-b[endpoint]
        if abs(d)<threshold:
            continue
        diff=(key(a)-key(b))*d
        correct+=1 if diff>0 else .5 if diff==0 else 0
        count+=1
    return (correct/count if count else None), count

def audit(rows,split):
    by=defaultdict(list)
    for r in rows:
        if r['split']==split:
            by[r['base']].append(r)
    for g in by.values():
        assert all(d['floors']==g[0]['floors'] and len(d['runs'])==8 for d in g)
        for d in g:
            d['score']=mean(map(utility,d['runs']))
            d['win']=mean(v[0] for v in d['runs'])
            d['balance']=mean(v[1] for v in d['runs'])
        for d in g:
            d['gain']=d['score']-mean(x['score'] for x in g)
    result=[]
    for kind,name in [('deity','神将'),('support','辅助之间'),('treasure','灵宝'),('scroll','秘卷'),('team','整阵')]:
        for level in [25,50,None]:
            groups=[[d for d in g if kind!='support' or d.get('role')=='support'] for g in by.values()
                    if g[0]['kind']==('deity' if kind=='support' else kind) and (not level or level==g[0]['level'])]
            values=[d for g in groups for d in g]
            def metric(fn,endpoint='score',threshold=.05):
                pairs=[accuracy(g,fn,endpoint,threshold) for g in groups]
                return [v*100 for v,_ in pairs if v is not None],sum(n for _,n in pairs)
            def band(a,b):
                rng=Random(90)
                diff=[y-x for x,y in zip(a,b)]
                means=sorted(sum(rng.choices(diff,k=len(diff)))/len(diff) for _ in range(3000))
                return [round(means[k],1) for k in [74,2924]]
            old,n=metric(lambda d:d['old'][0])
            now,_=metric(lambda d:d['now'][0])
            rec=dict(name=name,kind=kind,level=level,n=n,groups=len(groups),used=len(old),games=len(values)*8,
                     win=mean(d['win'] for d in values)*100,old=mean(old),now=mean(now),ci=band(old,now))
            for label in ['old','now']:
                if kind!='team':
                    rec[label+'single']=mean(metric(lambda d:d[label][3])[0])
                rec[label+'hp']=mean(metric(lambda d:d[label][0],'balance',.1)[0])
                rec[label+'wins']=mean(metric(lambda d:d[label][0],'win',.125)[0])
                rec[label+'plain']=mean(metric(lambda d:d[label][0]-d[label][1]-d[label][2])[0])
                rec[label+'regret']=100*mean(max(x['score'] for x in g)-mean(x['score'] for x in g if x[label][0]==max(y[label][0] for y in g)) for g in groups)
            result.append(rec)
    return result

def replay(label,device):
    d=load(perf/f'{label}-{device}.json')
    assert not d['errors'] and d['glError']==0 and d['after']['qualityTier']=='high'
    f=d['frames']
    b=[r for r in f if r[0]>=d['enter']]
    strong=[r for r in b if r[5]]
    ult=[r for r in d['actions'] if r[3]]
    if 'stress' in d['mode']:
        assert len(ult)==6 and all(x[2]=='ultimate' for x in ult)
    first=[r for r in b if 0<=r[0]-ult[0][0]<1000]
    def q(frames,index,p):
        return quant([r[index] for r in frames],p)
    return dict(build=d['build'],chrome=d['version'],mode=d['mode'],result=d['result'],gpuDevice=d['after']['renderer'],
      canvas=[d['after'][k] for k in ('canvasW','canvasH')],boot=d['boot'],campaign=d['campaign'],enter=d['enter']-d['start'],
      count=len(f),duration=(d['end']-d['start'])/1000,p95=q(f,1,.95),p99=q(f,1,.99),peak=q(f,1,1),
      battleP99=q(b,1,.99),battle50=sum(r[1]>50 for r in b),battlePeak=q(b,1,1),
      over33=sum(r[1]>33.4 for r in f),over50=sum(r[1]>50 for r in f),strong=q(strong,1,.99),first=q(first,1,1),
      cpu=mean(r[2] for r in strong),cpu99=q(strong,2,.99),calls=mean(r[4] for r in strong),draws=mean(r[3] for r in strong),
      gpu=quant(d['gpu'],.95) if d['gpu'] else 0,queries=len(d['gpu']),heap=d['after']['jsHeapMB'],tex=d['after']['peakTextureMiB'],
      uploads=d['after']['uploads'],mb=d['bytes']/1048576,casts=len(ult),
      hitches=[[round(r[0]-d['enter']),round(r[1],1)] for r in f if r[1]>33.4])

def pack():
    rows=load(root/'ratings.json')
    assert len(rows)==7328
    assert not {r['base'] for r in rows if r['split']=='fit'} & {r['base'] for r in rows if r['split']=='test'}
    training=audit(rows,'fit')
    metrics=audit(rows,'test')
    cards=[]
    for kind,n in [('deity',32),('treasure',24),('scroll',18)]:
        for level in [25,50]:
            by=defaultdict(list)
            for r in rows:
                if r['split']=='test' and (r['kind'],r['level'])==(kind,level):
                    by[r['id']].append(r)
            assert len(by)==n
            for key,group in by.items():
                d=group[0]
                assert len({(r['old'][3],r['now'][3]) for r in group})==1
                cards.append(dict(kind=kind,level=level,id=key,name=d['name'],role=d.get('role'),
                    old=d['old'][3],now=d['now'][3],games=len(group)*8,win=100*mean(r['win'] for r in group),
                    gain=100*mean(r['gain'] for r in group),balance=100*mean(r['balance'] for r in group)))
    runs=[]
    for i in (1,2,3):
        for device in ('desk','touch'):
            a,b=[replay(tag+str(i),device) for tag in ('base','v2')]
            for key in ('mode','result','chrome','gpuDevice','canvas','casts'):
                assert a[key]==b[key],key
            runs.append(dict(device=device,old=a,now=b))
    pixels=load(perf/'pixels-v2/summary.json')
    assert len(pixels)==16 and all(v==[0,0] for v in pixels.values())
    hands=load(perf/'pixels-v2/hands.json')
    assert hands and len({d['now']['build'] for d in runs})==1
    return dict(metrics=metrics,training=training,cards=cards,runs=runs,pixels=pixels,hands=hands)

if __name__=='__main__':
    data=pack()
    template=Path('scripts/v7_audit.html').read_text(encoding='utf8')
    payload=json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
    Path('Mythborne-V7.0-Performance.html').write_text(template.replace('/*DATA*/',payload),encoding='utf8')
