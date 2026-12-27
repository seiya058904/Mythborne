"""Calibrate the scale on the training split once, evaluate held-out blocks unchanged.
Example: python scripts/v72_fit.py base final
"""
import csv,json,sys
from pathlib import Path
import numpy as np

out=Path('output/v72')
def load(name):
    return json.loads((out/f'{name}.json').read_text(encoding='utf8'))

def center(a):
    return a-a.mean(axis=1,keepdims=True)

def matrix(blocks):
    def data(key):
        return np.array([[r[key] for r in b['runs']] for b in blocks])
    # A victory always outweighs the largest possible margin change.
    return data,center(np.log(data('power'))),center(data('win')+.24*data('margin'))

_,p,y=matrix(load('pilot'))
slope=(p*y).sum()/(p*p).sum()

def evaluate(tag):
    blocks=load(tag)
    data,p,y=matrix(blocks)
    # Absorb the block differences. Each row tests all 27 eligible substitutes.
    residual=y/slope-p
    wins=center(data('win').astype(float))
    ids=data('id')
    names=data('name')
    level=np.array([b['level'] for b in blocks])
    front=np.array([b['slot']<3 for b in blocks])
    overall=[]
    for key in np.unique(ids):
        i,j=np.where(ids==key)
        v=residual[i,j]
        def avg(a):return round(float(a[i,j].mean()),4)
        def pct(x):return round(float(np.expm1(x.mean())*100),2)
        err=1.96*v.std(ddof=1)/np.sqrt(len(v))
        row=dict(id=str(key),name=str(names[i[0],j[0]]),n=len(i),dev=pct(v),lo=pct(v-err),hi=pct(v+err),
            front=pct(v[front[i]]),back=pct(v[~front[i]]),relativeWin=avg(wins),
            trained=int(data('power')[i[level[i]==50][0],j[level[i]==50][0]]))
        for l in [25,40,50]:row[str(l)]=pct(v[level[i]==l])
        for k in ['win','alive','damage','heal','guard','shield','assist','control','casts','rounds']:
            row[k]=avg(data(k))
        overall.append(row)
    dev=np.abs([r['dev'] for r in overall])
    print(tag,'slope',round(slope,4),'wins',data('win').sum(),'MAE',round(dev.mean(),2),'median',np.median(dev),'in 5',sum(dev<=5))
    (out/f'{tag}-stats.json').write_text(json.dumps(dict(slope=slope,heroes=overall),ensure_ascii=False,indent=2),encoding='utf8')
    return blocks,overall

a,prev=evaluate(sys.argv[1])
b,current=evaluate(sys.argv[2])
assert [{k:v for k,v in r.items() if k!='runs'} for r in a]==[{k:v for k,v in r.items() if k!='runs'} for r in b]
for x,z in zip(a,b,strict=True):
    assert len(x['runs'])==len(z['runs'])==27
    for old,new in zip(x['runs'],z['runs'],strict=True):
        assert old['id']==new['id']
        if '--721' in sys.argv:
            rate=dict(luohou=4,laojun=7,nuwa=7,tieshan=8,jiang_ziya=8,shen_gongbao=5,sha_wujing=5,yunxiao=4,guanyin=3).get(new['id'],0)
            assert new['power']==old['power']+(old['power']*rate+50)//100
        elif new['id']!='laojun' or x['level']!=50:assert old['power']==new['power']
        else:assert new['power']==85070 and old['power']==82808
diff=matrix(b)[0]('win')-matrix(a)[0]('win')
print('W/L',int((diff>0).sum()),int((diff<0).sum()))
# Wins from the same team and seed are correlated. Resample the whole
# scenario, not its 27 substitutions, for the overall paired win delta.
blocks=diff.mean(axis=1)
rng=np.random.default_rng(729)
interval=np.percentile(rng.choice(blocks,(4000,len(blocks))).mean(axis=1),[2.5,97.5])
print('Block bootstrap, pp',round(100*blocks.mean(),3),(100*interval).round(3))
with (out/f'{sys.argv[2]}-heroes.csv').open('w',encoding='utf-8-sig',newline='') as fp:
    writer=csv.writer(fp)
    writer.writerow(['神将','满级证道','样本','基准偏差%','本轮偏差%','约95%下界','约95%上界',
        '前排%','后排%','25级%','40级%','50级%','胜率%','同场景胜差百分点','存活率%','伤害','治疗',
        '护盾','守护','助攻','控制','专属次数','轮数']+(['50级证道估算等效战力'] if '--721' in sys.argv else []))
    for old,r in sorted(zip(prev,current),key=lambda item:-item[1]['trained']):
        assert old['id']==r['id']
        if '--721' not in sys.argv and r['id']!='laojun':assert old['trained']==r['trained']
        writer.writerow([r['name'],r['trained'],r['n'],old['dev'],r['dev'],r['lo'],r['hi'],
            r['front'],r['back'],r['25'],r['40'],r['50'],*[round(r[k]*100,2) for k in ['win','relativeWin','alive']],
            *[r[k] for k in ['damage','heal','shield','guard','assist','control','casts','rounds']]]+([round(r['trained']*(1+r['50']/100))] if '--721' in sys.argv else []))
for old,r in sorted(zip(prev,current),key=lambda pair:pair[1]['dev']):
    assert old['id']==r['id']
    print('%-14s %+5.1f > %+5.1f   F/B %4.0f %4.0f    levels %4.0f %4.0f %4.0f'%(r['id'],old['dev'],r['dev'],r['front'],r['back'],r['25'],r['40'],r['50']))

# Check sensitivity without selecting or changing the primary calibration.
# Fix the baseline display for both groups as a separate effect-size check.
training=matrix(load('pilot'))
inputs=[matrix(battles) for battles in (a,b)]
ids=inputs[0][0]('id')
deity_ids=np.unique(ids)
for weight in [0,.12,.24,.36]:
    data,p,_=training
    scale=(p*center(data('win')+weight*data('margin'))).sum()/(p*p).sum()
    for label,(data,price,_) in zip(['base','live','frozen'],[inputs[0],inputs[1],(inputs[1][0],inputs[0][1],None)]):
        residual=center(data('win')+weight*data('margin'))/scale-price
        points={key:100*np.expm1(residual[ids==key].mean()) for key in deity_ids}
        deviations=np.abs(list(points.values()))
        print('sensitivity',weight,label,'MAE',round(deviations.mean(),3),'within',sum(deviations<=5),
              'laojun',round(points['laojun'],2))
