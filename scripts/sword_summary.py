"""Audit paired encounter identities, then export observed results for the sword study."""
from pathlib import Path
import csv,json
from statistics import mean

root=Path('output/sword')
def load(key):
    return json.loads((root/(key+'.json')).read_text(encoding='utf8'))

def summarize(a):
    def master(x):
        return next((u for u in x[3] if u[0]=='tongtian'),None)
    w=sum(x[0] for x in a)
    rounds=sum(x[2] for x in a)
    rows=[master(x)for x in a if master(x)]
    return [len(a),w,rounds,round(w*100/rounds,4),round(rounds/len(a),3),
            round(mean(x[2]for x in a if x[0]),3) if w else '',
            *(round(mean(u[i]for u in rows),3) if rows else '' for i in [1,14,12,21,10,7])]

records=[]
def compare(key,prior,after):
    assert len(prior)==len(after)
    for j,(a,b) in enumerate(zip(prior,after)):
        assert a['matches']==b['matches'] and a['t']==b['t']
        assert len(a['runs'])==len(b['runs'])==len(a['matches'])
        assert max(x[2] for x in b['runs'])<=50
        for label,items in [('前',a['runs']),('后',b['runs'])]:
            records.append([key,j,label,' '.join(a['t']['formation']),*summarize(items)])
        if j<8:
            print(key,j,summarize(a['runs'])[:6],summarize(b['runs'])[:6])
    if key=='random':
        for n in [0,1,2]:
            pair=[[x for r in group if sum(h in r['t']['formation'] for h in ['yuanshi','laojun'])==n for x in r['runs']]for group in (prior,after)]
            if not pair[0]:continue
            for label,items in zip(['前','后'],pair):
                print('allies',n,summarize(items))
                records.append(['random-group',n,label,'',*summarize(items)])

for k in ['sword35','sword40']:
    compare(k,load('swordOld'),load(k))
compare('sword45',load('swordOld')[:2],load('swordB'))
for k in ['swordPower90','swordPower100']:
    compare(k,load('swordHoldOld')[:2],load(k))
v=load('swordVerify')
assert len(v)==90
compare('course',load('../judgment/course3'),v[:8])
for r in v[:8]:
    print('scores',*[sum(x[0] for x in g)for g in [r['runs'][:120],r['runs'][120:]]])
compare('blind',load('../judgment/blind3')[:4],v[8:12])
compare('hold',load('swordHoldOld'),v[12:18])
compare('random',[r for r in load('../judgment/heroesFinal')if 'tongtian'in r['t']['formation']],v[18:])
compare('check',load('swordCheckOld'),load('swordCheck'))
for i in [0,1]:
    pairs=[(load('../judgment/course3')[5-i],v[5-i]),(load('../judgment/blind3')[2-i],v[10-i]),
           (load('swordHoldOld')[i],v[12+i]),(load('swordCheckOld')[i],load('swordCheck')[i])]
    all_runs=[[x for r in g for x in r['runs']] for g in zip(*pairs)]
    for side,label in enumerate(['前','后']):
        for group,items in [
            ('total',all_runs[side]),
            ('both-won',[x[side] for x in zip(*all_runs) if x[0][0] and x[1][0]]),
            ('above410',[x for r in pairs for x,m in zip(r[side]['runs'],r[side]['matches']) if m[0]>410])
        ]:
            records.append([group,i,label,' '.join(pairs[0][side]['t']['formation']),*summarize(items)])
with Path('docs/sword.csv').open('w',encoding='utf-8-sig',newline='') as f:
    w=csv.writer(f,lineterminator='\n')
    w.writerow('组别 序号 版本 阵容 场次 胜场 总轮数 百轮胜场 平均轮数 胜局轮数 通天有效输出 通天真伤 剑印直接扣血 通天实削怒 通天绝技次数 通天存活比例'.split())
    w.writerows(records)
