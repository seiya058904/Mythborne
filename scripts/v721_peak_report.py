"""Summarize locked V7.2.1 lineup replays. Run after peak721 validate."""
from pathlib import Path
import csv
import json
import sys
import numpy as np

src, out = map(Path, sys.argv[1:3])
out.mkdir(exist_ok=True, parents=True)

def load(key):
    return json.loads((src / (key+'.json')).read_text(encoding='utf8'))

def counts(rows):
    return dict(builds=len(rows), battles=sum(len(r['runs']) for r in rows),
                unresolved=sum(n > 1000 for r in rows for _, _, n in r['runs']))

def describe(runs):
    wins = [w for w, _, _ in runs]
    turns = [n for _, _, n in runs if n <= 1000]
    return dict(wins=sum(wins), n=len(wins), unresolved=len(wins)-len(turns),
                meanRounds=round(float(np.mean(turns)), 2), maxRounds=max(turns))

def evaluate(rows, course):
    ref = rows[0]
    assert all(r['matches']==ref['matches'] for r in rows)
    assert ref['t']==teams[0]
    stats = {}
    for r in rows:
        idx = teams.index(r['t'])
        result = stats[idx] = describe(r['runs'])
        if course=='standard':
            result['tour'] = describe(r['runs'][:120])
            result['summit'] = describe(r['runs'][120:])
        elif course!='stall':
            result['bands'] = [describe([v for v,(floor,_) in zip(r['runs'],r['matches'],strict=True)
                                         if low<=floor<low+50]) for low in (261,311,361)]
    if course in ('fresh','repeat','pooled'):
        # Keep all seeds of one floor together. Paired differences
        # within a floor can be strongly correlated across those seeds.
        assert [m[0] for m in ref['matches']]==list(range(261,411))*(6 if course=='pooled' else 3)
        rng = np.random.default_rng(182751)
        draws = rng.integers(0,150,(5000,150))
        raw = np.array([r['runs'] for r in rows])
        for i,r in enumerate(rows):
            pairs = stats[teams.index(r['t'])]['paired'] = {}
            for j,b in enumerate(rows):
                if i==j:
                    continue
                valid = (raw[i,:,2]<=1000) & (raw[j,:,2]<=1000)
                diff = (raw[i,:,0]-raw[j,:,0])*valid
                num = diff.reshape(-1,150).sum(0)[draws].sum(1)
                den = valid.reshape(-1,150).sum(0)[draws].sum(1)
                pairs[teams.index(b['t'])] = dict(gain=int((diff>0).sum()),loss=int((diff<0).sum()),
                    valid=int(valid.sum()),delta=round(100*float(diff.sum()/valid.sum()),2),
                    ci95=np.percentile(100*num/den,[2.5,97.5]).round(2).tolist())
    return stats

teams = load('frozen') + load('additional')
stages = 'seats frontier singles crosses shortlist resonance reseat trials equipment decider standard fresh extraStandard extraFresh repeat stall'.split()
summary = dict(teams=teams, counts={k:counts(load(k)) for k in stages})
for k in ('standard','fresh','repeat','stall'):
    rows = load(k) if k in ('repeat','stall') else load(k) + load('extra'+k.capitalize())
    summary[k] = evaluate(rows,k)
    with (out/('peak-'+k+'.csv')).open('w',encoding='utf-8-sig',newline='') as fp:
        writer = csv.writer(fp)
        writer.writerow(['team','floor','seed','outcome','rounds','remaining_hp_diff_per_mille'])
        for r in rows:
            for (floor,seed),(win,hp,n) in zip(r['matches'],r['runs'],strict=True):
                writer.writerow([teams.index(r['t']),floor,seed,'unresolved' if n>1000 else 'win' if win else 'loss',
                                 '' if n>1000 else n,'' if n>1000 else hp])
rows = [{**r,'runs':b['runs']+r['runs'],'matches':b['matches']+r['matches']}
        for r in load('repeat') for b in load('fresh') if b['t']==r['t']]
summary['pooled']=evaluate(rows,'pooled')
(out/'peak.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print('Battles',sum(v['battles'] for v in summary['counts'].values()))
for i,r in summary['standard'].items():
    fresh = summary['fresh'].get(i,{})
    print(i,r['tour']['wins'],r['summit']['wins'],r['wins'],fresh.get('wins'),
          [v['wins'] for v in fresh.get('bands',[])],fresh.get('paired',{}).get(0))
