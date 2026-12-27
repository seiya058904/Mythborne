"""Build the offline second-pass report from local measurements only. Run from repo root."""
import base64
from collections import defaultdict
from html import escape
import itertools
import json
import math
from pathlib import Path
import re
from statistics import mean, median

OUT=Path('output/phase2')
PW=Path('output/playwright')
UI=PW/'phase2'
def read(p):
    return json.loads(p.read_text(encoding='utf-8-sig'))
def data(k):
    return read(OUT/(k+'.json'))
def uri(p):
    kind='font/woff2' if p.suffix=='.woff2' else 'image/jpeg'
    return 'data:'+kind+';base64,'+base64.b64encode(p.read_bytes()).decode()

def pairs(group):
    dif=[y[0]-x[0] for a,b in group for x,y in zip(a,b,strict=True)]
    return dict(n=len(dif),up=dif.count(1),down=dif.count(-1))

def paired(rows):
    return dict(**pairs(r['runs'] for r in rows),wins=[
        sum(v[0] for r in rows for v in r['runs'][i]) for i in (0,1)])

def experiment():
    info=data('final')
    hero={r['id']:r for r in info['rows']}
    names={**{k:v['name'] for k,v in hero.items()},**info['treasures'],**info['scrolls']}
    groups=defaultdict(list)
    holdout=data('holdout')
    separate=defaultdict(list)
    for group in ('isolated','isolated2'):
        for r in data(group):separate[r['id']].append(r)
    assert len(separate)==9
    effect=[]
    for k,v in separate.items():
        sets=[paired([r for r in v if r['level']==lv]) for lv in [25,50]]
        output=None
        if k in hero:
            amounts=[mean(g[4]/g[1] for r in v for g in r['runs'][i]) for i in [0,1]]
            output=round(100*(amounts[1]/amounts[0]-1),1)
        effect.append(dict(name=names[k],**paired(v),bands=sets,output=output))
    effect.sort(key=lambda x:x['down']-x['up'])
    for r in holdout:groups[(r['level'],r['kind'],r['b'])].append(r)
    cases=defaultdict(list)
    for (lv,kind,b),group in groups.items():
        average=mean(v[0] for r in group for v in r['runs'][1])
        for r in group:cases[r['id']].append((r,average))
    lines=[]
    for k,v in cases.items():
        rs=[r for r,_ in v]
        point=mean(mean(run[0] for run in r['runs'][1])-avg for r,avg in v)
        full=[r for r in rs if r['level']==50]
        part=[a for r in full for a in r['runs'][1]]
        stats=[round(mean(a[i]/a[1] for a in part),2) for i in range(4,9)] if k in hero else []
        lines.append(dict(id=k,kind=rs[0]['kind'],name=names[k],power=hero[k]['total'] if k in hero else None,
          prev=hero[k]['old'] if k in hero else None,lift=round(point*100,2),stats=stats,**paired(rs),
          bands=[paired([r for r in rs if r['level']==lv]) for lv in [25,50]]))
    assert len(lines)==74
    assert len(holdout)==1512
    decks=[]
    for r in data('confirm')['result']:
        idx=r['pick']
        parts=[data('tour')[idx],next(x for x in data('summit') if x['i']==idx),r]
        assert all(all(a['t'][k]==r['t'][k] for k in ('formation','treasures','scrolls')) for a in parts)
        decks.append(dict(name=r['name'],wins=[sum(a[0] for a in x['runs'][0]) for x in parts],
          cards=[[names[id] for id in r['t'][part]] for part in ['formation','treasures','scrolls']]))
    summit={str(r['i']):sum(v[0] for v in r['runs'][0]) for r in data('summit')}
    advisor=data('advisor')
    def modes(rows):
        return dict(**pairs((a['runs'][0],b['runs'][0]) for a,b in zip(rows[::2],rows[1::2],strict=True)),
          wins=[sum(v[0] for r in rows[i::2] for v in r['runs'][0]) for i in [0,1]])
    advice=[modes([r for r in advisor if r['mode']==m]) for m in ('best_owned','stage_counter')]
    adv_ms=[round(median(r['elapsed'] for r in advisor[i::2]),2) for i in [0,1]]
    ratings=defaultdict(list)
    for r,(launch,restored) in zip(data('rating'),data('reference'),strict=True):
        ratings[(r['level'],r['kind'],r['b'])].append((launch,r['power'],restored,r['newPower'],sum(v[0] for v in r['runs'][0])))
    ranking=[]
    for kind in ('formation','treasures','scrolls'):
        trials=[(x,y) for g,records in ratings.items() if g[1]==kind
            for x,y in itertools.combinations(records,2) if x[-1]!=y[-1]]
        ranking.append([len(trials)]+[round(100*mean(.5 if a[i]==b[i] else int((a[i]-b[i])*(a[-1]-b[-1])>0)
                       for a,b in trials),2) for i in range(4)])
    return dict(lines=lines,effect=effect,decks=decks,summit=summit,rotation=paired(holdout),pilot=paired(data('pilot2')),
                advice=advice,adv_ms=adv_ms,ranking=ranking,
                thunder=sum(x[1]>=31 for r in holdout for x in r['runs'][1]),
                maxRound=max(x[1] for r in holdout for x in r['runs'][1]))

def cold(w,tag):
    rows=[read(UI/tag/f'{w}-{i}.json') for i in range(5)]
    assert not any(r['errors'] for r in rows)
    visits=rows[::2]
    def stats(r):
        # 44 x 50 ms. Clip to the same window after opening.close in each context.
        cells=[0]*44
        for t,gap in r['frames']:
            idx=int((t-r['ready'])//50)
            if 0<=idx<44:cells[idx]=max(cells[idx],round(gap))
        return cells
    frames=[stats(r) for r in visits]
    return dict(ready=round(median(r['ready'] for r in rows)),
      peak=median(max(f) for f in frames),sample=sorted(frames,key=max)[1],
      long=median(sum(gap>33.4 and t-r['ready']<2200 for t,gap in r['frames']) for r in visits),
      immediate=round(median(r['views']['settings'][0]+r['views']['settings'][2]-r['ready'] for r in rows[1::2])),
      panel=[round(median(r['views'][k][2] for r in rows)) for k in ['settings','roster','packs','campaign']],
      battle=round(median(r['battle']-r['ready'] for r in visits)),version=rows[0]['version'])

def perf(device,tag):
    r=read(PW/'refine'/f'phase2-{tag}-{device}.json')
    assert not r['errors'] and not r['glError']
    values=sorted(a[1] for a in r['frames'])
    casts=r['actions']
    return dict(sec=round((r['end']-r['start'])/1000,2),result=r['result'],n=len(values),
        p99=round(values[math.ceil(len(values)*.99)-1],2),peak=round(max(values),1),
        inArena=round(max(gap for t,gap,*_ in r['frames'] if t>=r['enter']),1),
        late=sum(x>33.4 for x in values),gpu=r['after']['peakTextureMiB'],build=r['build'],
        gaps=[round(b[0]-a[0]) for a,b in zip(casts,casts[1:]) if a[2]=='ultimate'],
        events=[a[1] for a in casts],arrival=round(r['enter']),entry=round(r['enter']-r['start']))

def metrics():
    result=experiment()
    result.update(cold=[[cold(w,k) for k in ['before','checked']] for w in [390,1440]],
        rng=data('battleRng'),odds=data('odds'))
    return result

def release():
    r=metrics()
    r['battles']=[[perf(d,k) for k in [v,w]] for d,v,w in [
        ('touch','before','done'),('desk','before','done'),('touch','s0','s3'),('desk','s0','s3'),('desk','n0','n3')]]
    for before,after in r['battles'][2:]:
        assert before['events']==after['events'] and len(after['gaps'])==5
        assert before['result'][:2]+before['result'][3:]==after['result'][:2]+after['result'][3:]
    r['tests']=int(re.search(r'Tests\s+(\d+) passed \(\d+\)',(OUT/'test-release.log').read_text(encoding='utf8')).group(1))
    offline=read(OUT/'offline-release/check-chrome/report.json')
    assert not offline['external'] and not offline['errors']
    r['offline']=offline['game']
    r['pack']=read(OUT/'offline-release/manifest.json')['sha256']
    r['build']=r['battles'][0][1]['build']
    assert all(b['build']==r['build'] for _,b in r['battles'])
    for k in ['manual','switch','turbo']:
        status=read(Path('output/v7/speed/phase2-checked')/(k+'.json'))
        assert status['build']==r['build'] and not status['errors']
        assert k+' pass' in (OUT/'speed-release.log').read_text(encoding='utf8')
    assert 'retry, restore' in (OUT/'retry-release.log').read_text(encoding='utf8')
    samples=read(PW/'refine/phase2-checked/summary.json')
    assert len(samples)==16 and not any(max(x) for x in samples.values())
    r['hand']=max(v['mae'] for v in read(PW/'refine/phase2-checked/hands.json').values())
    r['pages']=0
    for viewport in ['1440x810','390x844','844x390']:
        u=read(UI/'menus'/viewport/'report.json')
        assert not u['errors'] and not any(u['findings'].values())
        r['pages']+=len(u['findings'])
    archive=UI/'menus'
    sources={'home':archive/'1440x810/01-home.jpg','settings':archive/'844x390/02-settings.jpg',
        'packs':archive/'1440x810/09-packs.jpg','collection':archive/'390x844/06-grow.jpg',
        'secret':UI/'shots/390-secret.jpg','lineup':UI/'shots/390-lineup.jpg',
        'hand':UI/'shots/1440-hand.jpg','plan':archive/'1440x810/11-expedition.jpg'}
    r['spacing']={}
    for kind in ['old','live']:
        folder=UI/('shots' if kind=='live' else kind)
        for w in [390,844,1440]:
            key=kind+str(w)
            sources[key]=folder/f'{w}-volley.jpg'
            numbers=[row for row in read(folder/f'{w}-numbers.json') if row[0].startswith('-')]
            assert len(numbers)==6
            # Only compare hit labels whose vertical bounds intersect.
            gap=min(x2-x1-w1 for _,x1,y1,w1,h1 in numbers for _,x2,y2,_,h2 in numbers
                    if x2>x1 and y1+h1>y2 and y2+h2>y1)
            r['spacing'][key]=round(gap,1)
    # Check the visible guide, including its historical results, against the measured parties.
    assert len(r['decks'])==4
    for w in (390,844,1440):
        for note,deck in zip(read(UI/'shots'/f'{w}-notes.json'),r['decks'],strict=True):
            a,b,_=deck['wins']
            formation,treasures,scrolls=deck['cards']
            assert deck['name'] in note and f'前段 {a} 胜，后段 {b} 胜' in note and f'{a+b} 胜' in note
            for part in (formation[:3],formation[3:],treasures,scrolls):assert '、'.join(part) in note
    r['photos']={k:uri(p) for k,p in sources.items()}
    r['storm']=perf('touch','ship')['inArena']
    return r

if __name__=='__main__':
    result=release()
    fonts=Path('public/assets/type')
    page=Path(__file__).with_suffix('.html').read_text(encoding='utf8')
    for token,path in [('BRUSH','ma-shan-zheng.woff2'),('EXTRA','ma-shan-zheng-extended.woff2')]:
        page=page.replace('@@'+token+'@@',uri(fonts/path))
    page=page.replace('@@OFL@@',escape((fonts/'OFL.txt').read_text(encoding='utf8')))
    page=page.replace('@@DATA@@',json.dumps(result,ensure_ascii=False,separators=(',',':')).replace('</','<\\/'))
    out=Path('Mythborne-V7.0-Phase-II.html')
    out.write_text(page,encoding='utf8')
    print(out,out.stat().st_size)
